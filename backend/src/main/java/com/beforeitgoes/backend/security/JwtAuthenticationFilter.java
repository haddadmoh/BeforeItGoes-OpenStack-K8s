package com.beforeitgoes.backend.security;

import com.beforeitgoes.backend.Entities.Status;
import java.time.ZoneId;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            RestAuthenticationEntryPoint authenticationEntryPoint
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.authenticationEntryPoint = authenticationEntryPoint;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authorizationHeader = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authorizationHeader.substring(7);

        try {
            String username = jwtService.extractUsername(token);

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                CustomUserDetails userDetails = (CustomUserDetails) userDetailsService.loadUserByUsername(username);

                if (userDetails.getStatus() != Status.ACTIVE) {
                    authenticationEntryPoint.writeUnauthorized(
                            response,
                            "This account is blocked. Please contact an administrator."
                    );
                    return;
                }

                if (userDetails.getUser().getLastLogoutAt() != null
                        && jwtService.extractIssuedAt(token).isBefore(
                        userDetails.getUser().getLastLogoutAt().atZone(ZoneId.systemDefault()).toInstant()
                )) {
                    authenticationEntryPoint.writeUnauthorized(
                            response,
                            "The authentication token is no longer valid. Please sign in again."
                    );
                    return;
                }

                if (jwtService.isTokenValid(token, userDetails)) {
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities()
                    );
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.debug("JWT auth OK — user={} roles={} uri={}",
                            username, userDetails.getAuthorities(), request.getRequestURI());
                } else {
                    log.warn("JWT isTokenValid=false — user={} uri={} tokenExpiry={}",
                            username, request.getRequestURI(), jwtService.extractExpiration(token));
                    authenticationEntryPoint.writeUnauthorized(response, "The authentication token is invalid or expired.");
                    return;
                }
            }
        } catch (JwtException | IllegalArgumentException exception) {
            authenticationEntryPoint.writeUnauthorized(response, "The authentication token is invalid or expired.");
            return;
        }

        filterChain.doFilter(request, response);
    }
}