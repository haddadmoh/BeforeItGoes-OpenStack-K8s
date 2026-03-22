package com.beforeitgoes.backend.Services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class RecaptchaService {

    private final RestClient restClient;
    private final String secret;
    private final String siteKey;

    public RecaptchaService(
            @Value("${recaptcha.secret:}") String secret,
            @Value("${recaptcha.site-key:}") String siteKey
    ) {
        this.restClient = RestClient.builder()
                .baseUrl("https://www.google.com/recaptcha/api")
                .build();
        this.secret = secret;
        this.siteKey = siteKey;
    }
// de base est false ( true juste pour desactiver captcha )
    public boolean verifyToken(String token) {
        if (secret == null || secret.isBlank() || token == null || token.isBlank()) {
            return true;
        }

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("secret", secret);
        formData.add("response", token);

        try {
            RecaptchaVerificationResponse response = restClient.post()
                    .uri("/siteverify")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formData)
                    .retrieve()
                    .body(RecaptchaVerificationResponse.class);

            return response != null && Boolean.TRUE.equals(response.success());
        } catch (RestClientException exception) {
            return false;
        }
    }

    public String getSiteKey() {
        return siteKey;
    }

    private record RecaptchaVerificationResponse(Boolean success) {
    }
}
