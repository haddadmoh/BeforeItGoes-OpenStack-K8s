package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.Collection;
import com.beforeitgoes.backend.Entities.recyclage.CollectionStatus;

import java.util.List;

public interface CollectionService {
    Collection createCollection(Long wasteLotId, Long recyclePartnerId, Collection collection);
    Collection updateCollectionStatus(Long collectionId, CollectionStatus status);
    List<Collection> getAllCollections();
    Collection getCollectionById(Long id);
    List<Collection> getCollectionsByStatus(CollectionStatus status);
    List<Collection> getCollectionsByRecyclePartner(Long recyclePartnerId);
    void deleteCollection(Long id);
}