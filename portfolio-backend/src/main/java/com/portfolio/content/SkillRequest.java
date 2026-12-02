package com.portfolio.content;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SkillRequest(
    @NotBlank @Size(max = 120) String name,
    @Size(max = 120) String category,
    @Min(0) @Max(100) Integer proficiency,
    int displayOrder,
    boolean published,
    Long version
) {
    public SkillRequest(
        String name,
        String category,
        Integer proficiency,
        int displayOrder,
        boolean published
    ) {
        this(name, category, proficiency, displayOrder, published, null);
    }
}