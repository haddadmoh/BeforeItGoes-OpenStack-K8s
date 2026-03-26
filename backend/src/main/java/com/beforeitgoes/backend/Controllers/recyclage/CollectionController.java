package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.Collection;
import com.beforeitgoes.backend.Entities.recyclage.CollectionStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.recyclage.CollectionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/collections")
@RequiredArgsConstructor
public class CollectionController {

    private final CollectionService collectionService;
    private final UserRepository userRepository;


    @PostMapping
    public Collection createCollection(@RequestParam Long wasteLotId,
                                       @RequestParam Long recyclePartnerId,
                                       @RequestBody Collection collection) {
        return collectionService.createCollection(wasteLotId, recyclePartnerId, collection);
    }

    @PutMapping("/{id}/status")
    public Collection updateCollectionStatus(@PathVariable Long id,
                                             @RequestParam CollectionStatus status) {
        return collectionService.updateCollectionStatus(id, status);
    }

    @GetMapping
    public List<Collection> getAllCollections() {
        return collectionService.getAllCollections();
    }

    @GetMapping("/{id}")
    public Collection getCollectionById(@PathVariable Long id) {
        return collectionService.getCollectionById(id);
    }

    @GetMapping("/status/{status}")
    public List<Collection> getCollectionsByStatus(@PathVariable CollectionStatus status) {
        return collectionService.getCollectionsByStatus(status);
    }

    @DeleteMapping("/{id}")
    public void deleteCollection(@PathVariable Long id) {
        collectionService.deleteCollection(id);
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public List<Collection> getMyCollections(Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Authenticated user not found");
        }

        String email = principal.getName();

        User partner = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        return collectionService.getCollectionsByRecyclePartner(partner.getId());
    }
}