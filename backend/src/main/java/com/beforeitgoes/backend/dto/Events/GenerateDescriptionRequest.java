package com.beforeitgoes.backend.dto.Events;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class GenerateDescriptionRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 200, message = "Title too long")
    private String title;

    @NotBlank(message = "Category is required")
    @Pattern(regexp = "CAMPAIGN|MARKET|WORKSHOP|COLLECTION|OTHER",
            message = "Invalid category")
    private String category;

    @Size(max = 500, message = "Notes too long")
    private String notes;    // optional

    @Pattern(regexp = "EN|FR|AR", message = "Language must be EN, FR or AR")
    private String language; // defaults to EN if null
}