package com.portfolio.project;

import com.portfolio.validation.OptionalSafeUrl;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProjectImageRequest(
    @NotBlank
    @Size(max = 2048)
    @OptionalSafeUrl
    String imageUrl,

    @Size(max = 200)
    String altText,

    int displayOrder
) {
}
