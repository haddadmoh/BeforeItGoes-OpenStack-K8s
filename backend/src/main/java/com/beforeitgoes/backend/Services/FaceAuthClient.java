package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Config.FaceAuthProperties;
import com.beforeitgoes.backend.Exceptions.FaceAuthException;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;

@Service
public class FaceAuthClient {

    private final RestClient restClient;

    public FaceAuthClient(FaceAuthProperties properties) {
        this.restClient = RestClient.builder()
                .baseUrl(properties.baseUrl())
                .build();
    }

    public FaceEnrollmentResult enroll(String userId, String imageBase64) {
        try {
            FaceEnrollmentResponse response = restClient.post()
                    .uri("/signup-face")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(buildFormPayload(userId, imageBase64))
                    .retrieve()
                    .body(FaceEnrollmentResponse.class);

            if (response == null) {
                throw new FaceAuthException(HttpStatus.SERVICE_UNAVAILABLE, "Face ID unavailable", "The Face ID service returned an empty enrollment response.");
            }

            return new FaceEnrollmentResult(response.message(), response.modelName(), response.embeddingDimension(), response.metadata());
        } catch (RestClientResponseException exception) {
            throw mapServiceError(exception);
        } catch (RestClientException exception) {
            throw new FaceAuthException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Face ID unavailable",
                    "The Face ID service is temporarily unavailable. Please try again in a moment."
            );
        }
    }

    public FaceVerificationResult verify(String userId, String imageBase64) {
        try {
            FaceVerificationResponse response = restClient.post()
                    .uri("/signin-face")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(buildFormPayload(userId, imageBase64))
                    .retrieve()
                    .body(FaceVerificationResponse.class);

            if (response == null) {
                throw new FaceAuthException(HttpStatus.SERVICE_UNAVAILABLE, "Face ID unavailable", "The Face ID service returned an empty verification response.");
            }

            return new FaceVerificationResult(
                    response.message(),
                    response.match(),
                    response.confidence(),
                    response.cosineDistance(),
                    response.threshold()
            );
        } catch (RestClientResponseException exception) {
            throw mapServiceError(exception);
        } catch (RestClientException exception) {
            throw new FaceAuthException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Face ID unavailable",
                    "The Face ID service is temporarily unavailable. Please try again in a moment."
            );
        }
    }

    private MultiValueMap<String, String> buildFormPayload(String userId, String imageBase64) {
        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("user_id", userId);
        formData.add("image_base64", imageBase64);
        return formData;
    }

    private FaceAuthException mapServiceError(RestClientResponseException exception) {
        FaceServiceErrorResponse errorResponse = null;

        try {
            errorResponse = exception.getResponseBodyAs(FaceServiceErrorResponse.class);
        } catch (Exception ignored) {
            errorResponse = null;
        }

        String serviceMessage = errorResponse != null && errorResponse.message() != null && !errorResponse.message().isBlank()
                ? errorResponse.message()
                : "The Face ID service could not process the request.";

        Map<String, Object> details = errorResponse != null && errorResponse.details() != null && !errorResponse.details().isEmpty()
                ? errorResponse.details()
                : null;

        HttpStatus status = HttpStatus.resolve(exception.getStatusCode().value());
        if (status == null) {
            status = HttpStatus.BAD_GATEWAY;
        }

        if (status.is5xxServerError()) {
            return new FaceAuthException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Face ID unavailable",
                    "The Face ID service is temporarily unavailable. Please try again in a moment."
            );
        }

        String error = errorResponse != null && errorResponse.error() != null && !errorResponse.error().isBlank()
                ? errorResponse.error().replace('_', ' ')
                : "Face ID request failed";

        return new FaceAuthException(status, error, serviceMessage, details);
    }

    public record FaceEnrollmentResult(
            String message,
            String modelName,
            Integer embeddingDimension,
            Map<String, Object> metadata
    ) {
    }

    public record FaceVerificationResult(
            String message,
            boolean match,
            double confidence,
            double cosineDistance,
            double threshold
    ) {
    }

    private record FaceEnrollmentResponse(
            String message,
            @JsonProperty("model_name")
            String modelName,
            @JsonProperty("embedding_dimension")
            Integer embeddingDimension,
            Map<String, Object> metadata
    ) {
    }

    private record FaceVerificationResponse(
            String message,
            boolean match,
            double confidence,
            @JsonProperty("cosine_distance")
            double cosineDistance,
            double threshold
    ) {
    }

    private record FaceServiceErrorResponse(
            String error,
            String message,
            Map<String, Object> details
    ) {
    }
}
