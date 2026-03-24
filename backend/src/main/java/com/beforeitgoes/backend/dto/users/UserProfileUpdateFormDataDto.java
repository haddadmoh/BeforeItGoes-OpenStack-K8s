package com.beforeitgoes.backend.dto.users;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

@Getter
@Setter
public class UserProfileUpdateFormDataDto {

    @NotBlank(message = "Full name is required")
    @Size(min = 3, max = 120, message = "Full name must contain between 3 and 120 characters")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 190, message = "Email is too long")
    private String email;

    @Pattern(
            regexp = "^$|^[+0-9()\\-\\s]{8,20}$",
            message = "Phone number must contain only digits, spaces or + - ( )"
    )
    private String phone;

    @Size(max = 255, message = "Address must contain at most 255 characters")
    private String address;

    @Size(max = 120, message = "City must contain at most 120 characters")
    private String city;

    @Pattern(
            regexp = "^$|^[A-Za-z0-9\\-\\s]{3,12}$",
            message = "Postal code must contain between 3 and 12 valid characters"
    )
    private String postalCode;

    @Pattern(
            regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$",
            message = "Opening time must use the HH:mm format"
    )
    private String openingTime;

    @Pattern(
            regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$",
            message = "Closing time must use the HH:mm format"
    )
    private String closingTime;

    @Size(max = 1500, message = "Description must contain at most 1500 characters")
    private String description;

    @Pattern(
            regexp = "^$|^https?://.+$",
            message = "Photo URL must start with http:// or https://"
    )
    @Size(max = 500, message = "Photo URL must contain at most 500 characters")
    private String photoUrl;

    private MultipartFile photo;

    public UserProfileUpdateRequestDto toRequestDto(String resolvedPhotoUrl) {
        return new UserProfileUpdateRequestDto(
                fullName,
                email,
                phone,
                address,
                city,
                postalCode,
                openingTime,
                closingTime,
                description,
                resolvedPhotoUrl
        );
    }
}
