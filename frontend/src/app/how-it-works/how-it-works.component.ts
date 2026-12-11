import { Component } from '@angular/core';

// Presentation only: this page explains the app, it calls no API.
@Component({
  selector: 'app-how-it-works',
  templateUrl: './how-it-works.component.html',
  styleUrls: ['./how-it-works.component.css']
})
export class HowItWorksComponent {
  // CAP-40UF stock run shown in the "life of a reservation" picture: 10 -> 9 -> 9 -> 10.
  readonly bars = [{ x: 30, avail: 10 }, { x: 290, avail: 9 }, { x: 550, avail: 9 }, { x: 810, avail: 10 }];
  readonly cells = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  cellFill(barIndex: number, cell: number): string {
    const free = cell < this.bars[barIndex].avail;
    if (free) { return '#1f9d73'; }
    return barIndex === 1 ? '#8fb8e8' : '#1b5fa8';
  }

  // In-page links: a plain href="#map" would jump to the app home because of <base href="/">.
  scrollTo(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
