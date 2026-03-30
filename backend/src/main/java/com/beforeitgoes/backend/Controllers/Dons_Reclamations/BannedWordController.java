package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.BannedWord;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.BannedWordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/banned-words")
@RequiredArgsConstructor
public class BannedWordController {

    private final BannedWordRepository repo;

    @GetMapping
    public ResponseEntity<List<BannedWord>> getAll() {
        return ResponseEntity.ok(repo.findAll());
    }

    @PostMapping
    public ResponseEntity<?> add(@RequestBody Map<String, String> body) {
        String word = body.get("word");
        if (word == null || word.isBlank()) {
            return ResponseEntity.badRequest().body("Word is required.");
        }
        if (repo.existsByWordIgnoreCase(word.trim())) {
            return ResponseEntity.badRequest().body("Word already exists.");
        }
        BannedWord banned = BannedWord.builder()
                .word(word.trim().toLowerCase())
                .addedBy(body.getOrDefault("addedBy", "ADMIN"))
                .build();
        return ResponseEntity.ok(repo.save(banned));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}