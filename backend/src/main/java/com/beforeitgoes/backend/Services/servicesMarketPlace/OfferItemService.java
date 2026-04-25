package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferItemRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferItemResponseDTO;

import java.util.List;

public interface OfferItemService {

    // ✅ Ajouter un item à une offre
    OfferItemResponseDTO addItem(Long offerId, OfferItemRequestDTO dto, String vendorEmail);

    // ✅ Récupérer tous les items d'une offre
    List<OfferItemResponseDTO> getItemsByOffer(Long offerId);

    // ✅ Modifier un item
    OfferItemResponseDTO updateItem(Long itemId, OfferItemRequestDTO dto, String vendorEmail);

    // ✅ Supprimer un item
    void deleteItem(Long itemId, String vendorEmail);
}