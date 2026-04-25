package com.beforeitgoes.backend.dto.dtoMarketPlace;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class OfferReviewRequestDTO {

    @NotNull
    private Long reservationId;

    @NotNull @Min(1) @Max(5)
    private Integer rating;

    @Size(max = 1000)
    private String comment;
}
