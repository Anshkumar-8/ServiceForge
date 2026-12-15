import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { AppComponent } from './app.component';
import { TechnicianCalendarComponent } from './technician-calendar/technician-calendar.component';
import { PartsReservationComponent } from './parts-reservation/parts-reservation.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { HowItWorksComponent } from './how-it-works/how-it-works.component';
import { JobBoardComponent } from './job-board/job-board.component';

const routes: Routes = [
  { path: '', component: DashboardComponent },
  { path: 'job-board', component: JobBoardComponent },
  { path: 'how-it-works', component: HowItWorksComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  declarations: [
    AppComponent,
    TechnicianCalendarComponent,
    PartsReservationComponent,
    DashboardComponent,
    HowItWorksComponent,
    JobBoardComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    FormsModule,
    // Hash routing keeps SVG url(#id) references valid under <base href="/">
    // and needs no server rewrite rules.
    RouterModule.forRoot(routes, { useHash: true })
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
