package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.Collection;
import com.beforeitgoes.backend.Entities.recyclage.CollectionStatus;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CollectionRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.CollectionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CollectionServiceImpl implements CollectionService {

    private final CollectionRepository collectionRepository;
    private final WasteLotRepository wasteLotRepository;
    private final UserRepository userRepository;

    @Override
    public Collection createCollection(Long wasteLotId, Long recyclePartnerId, Collection collection) {
        collectionRepository.findByWasteLotId(wasteLotId).ifPresent(existing -> {
            throw new RuntimeException("A collection already exists for this waste lot");
        });

        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        User partner = userRepository.findById(recyclePartnerId)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        collection.setWasteLot(wasteLot);
        collection.setRecyclePartner(partner);
        collection.setStatus(CollectionStatus.PLANNED);

        wasteLot.setRecyclePartner(partner);
        wasteLot.setStatus(WasteLotStatus.COLLECTION_PLANNED);
        wasteLotRepository.save(wasteLot);

        return collectionRepository.save(collection);
    }

    @Override
    public Collection updateCollectionStatus(Long collectionId, CollectionStatus status) {
        Collection collection = collectionRepository.findById(collectionId)
                .orElseThrow(() -> new RuntimeException("Collection not found"));

        collection.setStatus(status);

        WasteLot wasteLot = collection.getWasteLot();

        if (status == CollectionStatus.DONE) {
            collection.setCollectedAt(LocalDateTime.now());
            wasteLot.setStatus(WasteLotStatus.COLLECTED);
        }
        else if (status == CollectionStatus.CANCELLED) {
            wasteLot.setStatus(WasteLotStatus.COLLECTION_PLANNED);
        }
        else if (status == CollectionStatus.FAILED) {
            wasteLot.setStatus(WasteLotStatus.COLLECTION_PLANNED);
        }

        wasteLotRepository.save(wasteLot);
        return collectionRepository.save(collection);
    }
    @Override
    public List<Collection> getAllCollections() {
        return collectionRepository.findAll();
    }

    @Override
    public Collection getCollectionById(Long id) {
        return collectionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Collection not found"));
    }

    @Override
    public List<Collection> getCollectionsByStatus(CollectionStatus status) {
        return collectionRepository.findByStatus(status);
    }

    @Override
    public List<Collection> getCollectionsByRecyclePartner(Long recyclePartnerId) {
        return collectionRepository.findByRecyclePartnerId(recyclePartnerId);
    }

    @Override
    public void deleteCollection(Long id) {
        Collection collection = collectionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Collection not found"));

        WasteLot wasteLot = collection.getWasteLot();

        if (wasteLot != null) {
            wasteLot.setStatus(WasteLotStatus.COLLECTION_PLANNED);
            wasteLotRepository.save(wasteLot);
        }

        collectionRepository.delete(collection);
    }
}