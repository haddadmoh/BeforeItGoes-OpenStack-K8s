package com.beforeitgoes.backend.dto.dtoMarketPlace;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class OfferItemRequestDTO {

    @NotBlank(message = "Item name is required.")
    private String name;

    @NotNull(message = "Quantity is required.")
    @Min(value = 1, message = "Quantity must be greater than 0.")
    private Integer quantity;
}