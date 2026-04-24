package com.beforeitgoes.backend.dto.recyclage;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CollectionConfirmationRequest {
    private Double collectedQuantity;
    private String collectionNotes;
}
