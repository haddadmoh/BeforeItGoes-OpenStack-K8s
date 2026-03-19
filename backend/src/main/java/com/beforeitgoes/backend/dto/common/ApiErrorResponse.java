package com.beforeitgoes.backend.dto.common;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
        int status,
        String error,
        String message,
        Instant timestamp,
        Map<String, String> fields,
        Map<String, Object> details
) {
}
