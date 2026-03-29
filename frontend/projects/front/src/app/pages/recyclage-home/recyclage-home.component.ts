import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-recyclage-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './recyclage-home.component.html',
  styleUrls: ['./recyclage-home.component.css'],
})
export class RecyclageHomeComponent implements OnInit {
  userRole: string | null = null;

  stats = [
    { value: '128 kg', label: 'Déchets recyclés' },
    { value: '24', label: 'Déclarations enregistrées' },
    { value: '18', label: 'Collectes réalisées' },
    { value: '76 kg', label: 'Compost produit' },
  ];

  benefits = [
    {
      title: 'Réduction du gaspillage',
      text: 'Les produits non consommables sont orientés vers une valorisation responsable au lieu d’être jetés.',
    },
    {
      title: 'Impact environnemental',
      text: 'Le recyclage limite les déchets organiques et favorise une gestion plus durable.',
    },
    {
      title: 'Économie circulaire',
      text: 'Les déchets peuvent être transformés et réutilisés dans une logique utile et locale.',
    },
  ];

  vendorActions = [
    {
      title: 'Déclarer un déchet',
      text: 'Enregistrez rapidement un lot non consommable à recycler.',
      link: '/recyclage/declarer',
      button: 'Déclarer',
    },
    {
      title: 'Mes déchets',
      text: 'Consultez tous les déchets que vous avez déjà déclarés.',
      link: '/recyclage/mes-dechets',
      button: 'Voir mes déchets',
    },
    {
      title: 'Suivi du recyclage',
      text: 'Suivez l’évolution de vos lots du dépôt jusqu’à la valorisation.',
      link: '/recyclage/suivi',
      button: 'Suivre',
    },
  ];

  partnerActions = [
    {
      title: 'Déchets disponibles',
      text: 'Parcourez les lots déclarés disponibles et choisissez ceux que vous souhaitez prendre en charge.',
      link: '/recyclage/available-waste',
      button: 'Voir',
    },
    {
      title: 'Déchets assignés',
      text: 'Consultez les lots déjà pris en charge ou liés à votre activité.',
      link: '/recyclage/dechets-assignes',
      button: 'Voir',
    },
    {
      title: 'Collectes',
      text: 'Gérez vos collectes planifiées et leur avancement.',
      link: '/recyclage/collectes',
      button: 'Accéder',
    },
    {
      title: 'Traitement',
      text: 'Traitez les lots collectés et valorisez-les.',
      link: '/recyclage/traitement',
      button: 'Traiter',
    },
  ];

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.userRole = this.getCurrentUserRole();
  }

  getCurrentUserRole(): string | null {
    return this.authService.session()?.role ?? null;
  }

  isVendor(): boolean {
    return this.userRole === 'VENDOR';
  }

  isRecyclePartner(): boolean {
    return this.userRole === 'RECYCLE_PARTNER';
  }

  isClient(): boolean {
    return this.userRole === 'CLIENT';
  }
}