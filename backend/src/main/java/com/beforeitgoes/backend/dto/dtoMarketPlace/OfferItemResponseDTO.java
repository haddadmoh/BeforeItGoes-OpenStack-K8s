package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class OfferItemResponseDTO {

    private Long   id;
    private String name;
    private int    quantity;
    private Long   offerId;
}