package com.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.brand")
public class BrandProperties {

    private String name = "VELANTURE";
    private String shortName = "VELANTURE";
    private String tagline = "A Collaborative Digital Solutions Team";
    private String supportEmail = "";
    private String websiteUrl = "";

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = (name == null || name.isBlank()) ? "VELANTURE" : name.trim();
    }

    public String getShortName() {
        return shortName;
    }

    public void setShortName(String shortName) {
        this.shortName = (shortName == null || shortName.isBlank()) ? getName() : shortName.trim();
    }

    public String getTagline() {
        return tagline;
    }

    public void setTagline(String tagline) {
        this.tagline = (tagline == null || tagline.isBlank())
            ? "A Collaborative Digital Solutions Team"
            : tagline.trim();
    }

    public String getSupportEmail() {
        return supportEmail;
    }

    public void setSupportEmail(String supportEmail) {
        this.supportEmail = supportEmail == null ? "" : supportEmail.trim();
    }

    public String getWebsiteUrl() {
        return websiteUrl;
    }

    public void setWebsiteUrl(String websiteUrl) {
        this.websiteUrl = websiteUrl == null ? "" : websiteUrl.trim();
    }
}
