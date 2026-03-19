package com.beforeitgoes.backend.Config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "beforeitgoes.oauth2")
public class OAuth2AppProperties {

    private String frontCallbackUrl;
    private String adminCallbackUrl;

    public String getFrontCallbackUrl() {
        return frontCallbackUrl;
    }

    public void setFrontCallbackUrl(String frontCallbackUrl) {
        this.frontCallbackUrl = frontCallbackUrl;
    }

    public String getAdminCallbackUrl() {
        return adminCallbackUrl;
    }

    public void setAdminCallbackUrl(String adminCallbackUrl) {
        this.adminCallbackUrl = adminCallbackUrl;
    }
}
