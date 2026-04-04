import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { EventService, Event } from '../../core/services/event.service';

@Component({
  selector: 'app-events',
  imports: [CommonModule, RouterLink],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss',
})
export class EventsComponent implements OnInit {
  private router = inject(Router);
  private eventService = inject(EventService);

  events: Event[] = [];
  filteredEvents: Event[] = [];
  selectedStatus: string = 'ALL';
  selectedCategory: string = 'ALL';
  isLoading = true;

  statuses = ['ALL', 'UPCOMING', 'ONGOING', 'FINISHED'];
  categories = ['ALL', 'MARKET', 'WORKSHOP', 'CAMPAIGN', 'COLLECTION', 'OTHER'];

  ngOnInit(): void {
    this.eventService.getEvents().subscribe({
      next: (data) => {
        this.events = data;
        this.filteredEvents = data;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  filterEvents(): void {
    this.filteredEvents = this.events.filter(event => {
      const matchStatus = this.selectedStatus === 'ALL' || event.status === this.selectedStatus;
      const matchCategory = this.selectedCategory === 'ALL' || event.category === this.selectedCategory;
      return matchStatus && matchCategory;
    });
  }

  onStatusChange(status: string): void {
    this.selectedStatus = status;
    this.filterEvents();
  }

  onCategoryChange(category: string): void {
    this.selectedCategory = category;
    this.filterEvents();
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      UPCOMING: 'status-upcoming',
      ONGOING: 'status-ongoing',
      FINISHED: 'status-finished',
      CANCELLED: 'status-cancelled',
    };
    return map[status] || '';
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  onRegisterClick(): void {
    this.router.navigate(['/sign-in']);
  }
}