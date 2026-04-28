package com.beforeitgoes.backend.Config;

import com.beforeitgoes.backend.security.CustomUserDetailsService;
import com.beforeitgoes.backend.security.JwtAuthenticationFilter;
import com.beforeitgoes.backend.security.RestAuthenticationEntryPoint;
import com.beforeitgoes.backend.security.oauth2.HttpCookieOAuth2AuthorizationRequestRepository;
import com.beforeitgoes.backend.security.oauth2.OAuth2AuthenticationFailureHandler;
import com.beforeitgoes.backend.security.oauth2.OAuth2AuthenticationSuccessHandler;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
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
@EnableConfigurationProperties({OAuth2AppProperties.class, FaceAuthProperties.class})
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
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(authenticationEntryPoint)
                )
                .authenticationProvider(authenticationProvider())
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ASYNC, jakarta.servlet.DispatcherType.ERROR).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/signup",
                                "/api/auth/signin",
                                "/api/auth/quick-login",
                                "/api/auth/verify-email",
                                "/api/auth/resend-verification-code",
                                "/api/auth/forgot-password",
                                "/api/auth/reset-password",
                                "/api/face/verify"
                        ).permitAll()

                        .requestMatchers(HttpMethod.POST, "/api/chat").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/assistant/chat").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/assistant/autocomplete").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/assistant/autocomplete/select").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/assistant/route-suggestions").permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/auth/confirm-email",
                                "/api/auth/recaptcha-config",
                                "/api/auth/reset-password/validate",
                                "/api/auth/external/**",
                                "/oauth2/**",
                                "/login/oauth2/**",
                                "/subscriptionPlans/**",
                                "/offers/**"
                        ).permitAll()

                        .requestMatchers(HttpMethod.GET, "/api/assistant/health").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/public/**", "/uploads/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/weather/vendors", "/api/weather/vendor/**", "/api/weather/pickup-suggestion/**").permitAll()
                        .requestMatchers("/ws/**", "/ws-notifications/**").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        .requestMatchers(HttpMethod.GET, "/Event/getEvents", "/Event/getEventById/**", "/Event/getEventsPaged").permitAll()
                        .requestMatchers(HttpMethod.GET, "/EventStats/getStats").permitAll()
                        .requestMatchers(HttpMethod.GET, "/weather/forecast").permitAll()
                        .requestMatchers(HttpMethod.GET, "/checkin").permitAll()
                        .requestMatchers(HttpMethod.GET, "/EventParticipation/exportIcal/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/associations/active").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/donations").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/reclamations").hasRole("ADMIN")
                        .requestMatchers("/api/donations/stats/**").hasRole("ADMIN")
                        .requestMatchers("/api/associations/**").hasRole("ADMIN")
                        .requestMatchers("/api/banned-words/**").hasRole("ADMIN")

                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/users/me/**").authenticated()
                        .requestMatchers("/api/donations/**").authenticated()
                        .requestMatchers("/api/reclamations/**").authenticated()
                        .requestMatchers("/api/vendor-goals/**").authenticated()
                        .requestMatchers("/api/impact/**").authenticated()
                        .requestMatchers("/subscriptions/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/subscriptionPlans/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/subscriptionPlans/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/subscriptionPlans/**").hasRole("ADMIN")
                        .requestMatchers("/payments/**").authenticated()
                        .requestMatchers("/api/notifications/**").authenticated()
                        .requestMatchers("/recommendation/**").authenticated()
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
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(
                "http://localhost:4200",
                "http://127.0.0.1:4200",
                "http://localhost:4201",
                "http://127.0.0.1:4201",
                "http://192.168.1.2:4200",
                "http://192.168.1.2:4201"
        ));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "Origin", "X-Session-Id"));
        configuration.setExposedHeaders(List.of("Authorization"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
