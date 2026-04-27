package com.beforeitgoes.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    public RestAuthenticationEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {
        writeResponse(response, HttpStatus.UNAUTHORIZED, "Unauthorized", authException.getMessage());

        // 👇 Ajoute cette ligne temporaire
        System.out.println("🔴 BLOCKED URL: " + request.getRequestURI() + " | Method: " + request.getMethod());
        writeResponse(response, HttpStatus.UNAUTHORIZED, "Unauthorized", authException.getMessage());
        // test
        System.out.println("🔴 BLOCKED URL: " + request.getRequestURI() + " | Method: " + request.getMethod() + " | Path: " + request.getServletPath());
        writeResponse(response, HttpStatus.UNAUTHORIZED, "Unauthorized", authException.getMessage());

    }


    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException
    ) throws IOException {
        writeResponse(response, HttpStatus.FORBIDDEN, "Forbidden", "You are not allowed to access this resource.");
    }

    public void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
        writeResponse(response, HttpStatus.UNAUTHORIZED, "Unauthorized", message);
    }

    private void writeResponse(HttpServletResponse response, HttpStatus status, String error, String message)
            throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("error", error);
        body.put("message", message);
        body.put("timestamp", Instant.now());

        objectMapper.writeValue(response.getOutputStream(), body);
    }


}
