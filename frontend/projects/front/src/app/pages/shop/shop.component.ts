import { Component } from '@angular/core';

@Component({
  selector: 'app-shop',
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.scss',
})
export class ShopComponent {
  readonly products = [
    { image: 'img/product/5.png', name: 'Bakery Bundle', price: '$18.00' },
    { image: 'img/product/6.png', name: 'Fruit Selection', price: '$11.50' },
    { image: 'img/product/7.png', name: 'Ready Meals', price: '$21.90' },
    { image: 'img/product/8.png', name: 'Organic Box', price: '$16.40' },
  ];
}
