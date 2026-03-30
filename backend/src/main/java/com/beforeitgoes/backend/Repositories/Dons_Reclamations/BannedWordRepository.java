package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.BannedWord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BannedWordRepository extends JpaRepository<BannedWord, Long> {
    @Query("SELECT LOWER(b.word) FROM BannedWord b")
    List<String> findAllWords();
    boolean existsByWordIgnoreCase(String word);
}