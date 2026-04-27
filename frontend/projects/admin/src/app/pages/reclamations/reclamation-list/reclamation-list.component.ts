import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  ReclamationService,
  ReclamationDto,
  ReclamationStatus,
} from '../../../core/services/reclamation.service';

interface BannedWord {
  id: number;
  word: string;
  addedBy: string;
  addedAt: string;
}

@Component({
  selector: 'app-reclamation-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation-list.component.html',
  styleUrl: './reclamation-list.component.scss',
})
export class ReclamationListComponent implements OnInit {
  private readonly reclamationService = inject(ReclamationService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  private readonly bannedWordsUrl = `${environment.apiBaseUrl}/api/banned-words`;

  reclamations: ReclamationDto[] = [];
  isLoading = false;
  errorMessage = '';

  // Pagination
  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  // Filtres
  search = '';
  selectedStatus = '';

  readonly statuses: ReclamationStatus[] = ['OUVERTE', 'EN_COURS', 'RESOLUE', 'REJETEE'];

  // ✅ Banned Words Modal
  isBannedModalOpen = false;
  bannedWords: BannedWord[] = [];
  isLoadingBanned = false;
  bannedError = '';
  newWord = '';
  isAddingWord = false;
  addWordError = '';
  addWordSuccess = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.reclamationService
      .getAll(this.page, this.size, this.search, this.selectedStatus)
      .subscribe({
        next: (data) => {
          this.reclamations = data.content;
          this.totalElements = data.totalElements;
          this.totalPages = data.totalPages;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Unable to load reclamations.';
          this.isLoading = false;
        },
      });
  }

  applyFilters(): void {
    this.page = 0;
    this.load();
  }

  resetFilters(): void {
    this.search = '';
    this.selectedStatus = '';
    this.page = 0;
    this.load();
  }

  goToPage(p: number): void {
    this.page = p;
    this.load();
  }

  viewDetail(id: number): void {
    void this.router.navigate(['/admin/reclamations', id]);
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'OUVERTE': return 'bg-label-warning';
      case 'EN_COURS': return 'bg-label-info';
      case 'RESOLUE': return 'bg-label-success';
      case 'REJETEE': return 'bg-label-danger';
      default: return 'bg-label-secondary';
    }
  }

  getPriorityBadge(priority: string): string {
    switch (priority) {
      case 'HAUTE':   return 'bg-label-danger';
      case 'MOYENNE': return 'bg-label-warning';
      case 'BASSE':   return 'bg-label-success';
      default:        return 'bg-label-secondary';
    }
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i);
  }

  // ════════════════════════════════════════
  // ✅ Banned Words
  // ════════════════════════════════════════

  openBannedModal(): void {
    this.isBannedModalOpen = true;
    this.newWord = '';
    this.addWordError = '';
    this.addWordSuccess = '';
    this.loadBannedWords();
  }

  closeBannedModal(): void {
    this.isBannedModalOpen = false;
    this.bannedWords = [];
    this.newWord = '';
    this.addWordError = '';
    this.addWordSuccess = '';
  }

  loadBannedWords(): void {
    this.isLoadingBanned = true;
    this.bannedError = '';
    this.http.get<BannedWord[]>(this.bannedWordsUrl).subscribe({
      next: (data) => {
        this.bannedWords = data;
        this.isLoadingBanned = false;
      },
      error: () => {
        this.bannedError = 'Unable to load banned words.';
        this.isLoadingBanned = false;
      },
    });
  }

  addWord(): void {
    if (!this.newWord.trim()) return;
    this.isAddingWord = true;
    this.addWordError = '';
    this.addWordSuccess = '';

    this.http.post<BannedWord>(this.bannedWordsUrl, {
      word: this.newWord.trim().toLowerCase(),
      addedBy: 'ADMIN',
    }).subscribe({
      next: (word) => {
        this.bannedWords.push(word);
        this.newWord = '';
        this.addWordSuccess = 'Word added successfully!';
        this.isAddingWord = false;
        setTimeout(() => this.addWordSuccess = '', 3000);
      },
      error: (err) => {
        this.addWordError = err?.error ?? 'Word already exists or invalid.';
        this.isAddingWord = false;
      },
    });
  }

  deleteWord(id: number): void {
    if (!confirm('Delete this word?')) return;
    this.http.delete(`${this.bannedWordsUrl}/${id}`).subscribe({
      next: () => {
        this.bannedWords = this.bannedWords.filter(w => w.id !== id);
      },
      error: () => alert('Unable to delete word.'),
    });
  }
}