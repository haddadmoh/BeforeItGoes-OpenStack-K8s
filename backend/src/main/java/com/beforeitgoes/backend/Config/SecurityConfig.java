package com.beforeitgoes.backend.Config;

import com.beforeitgoes.backend.security.CustomUserDetailsService;
import com.beforeitgoes.backend.security.JwtAuthenticationFilter;
import com.beforeitgoes.backend.security.RestAuthenticationEntryPoint;
import com.beforeitgoes.backend.security.oauth2.HttpCookieOAuth2AuthorizationRequestRepository;
import com.beforeitgoes.backend.security.oauth2.OAuth2AuthenticationFailureHandler;
import com.beforeitgoes.backend.security.oauth2.OAuth2AuthenticationSuccessHandler;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties(OAuth2AppProperties.class)
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final CustomUserDetailsService customUserDetailsService;
    private final PasswordEncoder passwordEncoder;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;
    private final OAuth2AuthenticationSuccessHandler oauth2AuthenticationSuccessHandler;
    private final OAuth2AuthenticationFailureHandler oauth2AuthenticationFailureHandler;
    private final ObjectProvider<org.springframework.security.oauth2.client.registration.ClientRegistrationRepository> clientRegistrationRepositoryProvider;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            CustomUserDetailsService customUserDetailsService,
            PasswordEncoder passwordEncoder,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository,
            OAuth2AuthenticationSuccessHandler oauth2AuthenticationSuccessHandler,
            OAuth2AuthenticationFailureHandler oauth2AuthenticationFailureHandler,
            ObjectProvider<org.springframework.security.oauth2.client.registration.ClientRegistrationRepository> clientRegistrationRepositoryProvider
    ) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.customUserDetailsService = customUserDetailsService;
        this.passwordEncoder = passwordEncoder;
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.authorizationRequestRepository = authorizationRequestRepository;
        this.oauth2AuthenticationSuccessHandler = oauth2AuthenticationSuccessHandler;
        this.oauth2AuthenticationFailureHandler = oauth2AuthenticationFailureHandler;
        this.clientRegistrationRepositoryProvider = clientRegistrationRepositoryProvider;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(authenticationEntryPoint)
                )
                .authenticationProvider(authenticationProvider())
                .authorizeHttpRequests(auth -> auth
                        // ── OPTIONS (CORS preflight) ───────────────────────
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // ── N8N automation (from A) ─────────────────────────
                        .requestMatchers(HttpMethod.POST,   "/offers/archive-expired").permitAll()
                        .requestMatchers(HttpMethod.DELETE, "/offers/delete-old-archived").permitAll()

                        // ── Auth publique ───────────────────────────────────
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/signup",
                                "/api/auth/signin").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/auth/confirm-email",
                                "/api/auth/recaptcha-config",
                                "/api/auth/external/**",
                                "/oauth2/**",
                                "/login/oauth2/**").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/public/**",
                                "/uploads/**").permitAll()

                        // ── WebSocket endpoint ──────────────────────────────
                        .requestMatchers("/ws/**").permitAll()
                        .requestMatchers("/api/payments/webhook").permitAll()
                        .requestMatchers("/error").permitAll()

                        // ── Autres règles ───────────────────────────────
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/users/me/**").authenticated()

                        // ── Delivery endpoints ──────────────────────────────
                        .requestMatchers(HttpMethod.PUT, "/deliveries/delivery-men/*/position")
                            .permitAll()
                        .requestMatchers(HttpMethod.PUT, "/deliveries/livreur/*/position")
                            .permitAll()
                        .requestMatchers(HttpMethod.PUT, "/deliveries/delivery-men/*/status")
                            .permitAll()
                        .requestMatchers(HttpMethod.PUT, "/deliveries/driver/*/status")
                            .permitAll()
                        .requestMatchers(HttpMethod.POST, "/deliveries/*/assign")
                            .hasAnyRole("VENDOR", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/deliveries/*/fail")
                            .hasAnyRole("VENDOR", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/deliveries/*/cancel")
                            .hasAnyRole("VENDOR", "ADMIN", "CLIENT")
                        .requestMatchers(HttpMethod.POST, "/deliveries/*/rate")
                            .hasAnyRole("CLIENT", "ADMIN")

                        // ── OfferReview (B) — /reviews ──────────────────────────
                        .requestMatchers(HttpMethod.POST, "/reviews")
                            .hasAnyRole("CLIENT")
                        .requestMatchers(HttpMethod.GET, "/reviews/**")
                            .authenticated()

                        // ── Review avec réactions (A) — /api/reviews ────────────
                        .requestMatchers(HttpMethod.GET,
                                "/api/offers/*/reviews",
                                "/api/offers/*/rating").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/reviews").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/offers/*/reviews/me").authenticated()

                        // ── Delivery driver status + analytics ──────────────────
                        .requestMatchers(HttpMethod.GET, "/deliveries/analytics")
                            .hasRole("ADMIN")

                        // ── Analytics ───────────────────────────────────────────
                        .requestMatchers(HttpMethod.GET, "/analytics/vendor")
                            .hasAnyRole("VENDOR")
                        .requestMatchers(HttpMethod.GET, "/analytics/admin")
                            .hasRole("ADMIN")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        if (clientRegistrationRepositoryProvider.getIfAvailable() != null) {
            http.oauth2Login(oauth2 -> oauth2
                    .authorizationEndpoint(authorization -> authorization
                            .authorizationRequestRepository(authorizationRequestRepository)
                    )
                    .successHandler(oauth2AuthenticationSuccessHandler)
                    .failureHandler(oauth2AuthenticationFailureHandler)
            );
        }

        return http.build();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(customUserDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of(
                "http://localhost:*",
                "http://127.0.0.1:*"
        ));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of(
                "Authorization", "Content-Type", "Accept", "Origin",
                "X-API-Key"   // pour les endpoints n8n automation
        ));
        configuration.setExposedHeaders(List.of("Authorization"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
