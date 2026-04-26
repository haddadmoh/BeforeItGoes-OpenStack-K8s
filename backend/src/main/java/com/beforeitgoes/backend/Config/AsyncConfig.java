package com.beforeitgoes.backend.Config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

@Configuration
@EnableAsync
public class AsyncConfig {
    // ✅ Active @Async pour l'envoi d'email non-bloquant
}