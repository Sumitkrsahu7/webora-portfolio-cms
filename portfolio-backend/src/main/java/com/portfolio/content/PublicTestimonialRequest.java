package com.portfolio.content;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Public client review submission payload.
 * Intentionally restricts fields so clients cannot inject arbitrary media URLs or displayOrder.
 */
public record PublicTestimonialRequest(
    @NotBlank(message = "Please enter your name.")
    @Size(max = 160, message = "Name cannot exceed 160 characters.")
    String name,

    @Size(max = 160, message = "Role cannot exceed 160 characters.")
    String role,

    @Size(max = 160, message = "Company cannot exceed 160 characters.")
    String company,

    @NotBlank(message = "Please write your review.")
    @Size(min = 10, max = 2000, message = "Review must be between 10 and 2000 characters.")
    String content,

    @Size(max = 160, message = "Project title cannot exceed 160 characters.")
    String projectTitle,

    @Size(max = 160)
    String hpField
) {}
