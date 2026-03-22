import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SubscriptionsPlanComponent } from './subscriptions-plan.component';

describe('SubscriptionsPlanComponent', () => {
  let component: SubscriptionsPlanComponent;
  let fixture: ComponentFixture<SubscriptionsPlanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SubscriptionsPlanComponent], // utilise declarations et pas imports
    }).compileComponents();

    fixture = TestBed.createComponent(SubscriptionsPlanComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
