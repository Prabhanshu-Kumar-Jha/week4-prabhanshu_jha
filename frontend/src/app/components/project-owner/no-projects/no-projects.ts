import { Component } from '@angular/core';

/** Shown on the owner dashboard when `GET /api/projects/owner/{id}` returns `[]`. */
@Component({
  selector: 'app-no-projects',
  standalone: false,
  templateUrl: './no-projects.html',
  styleUrl: './no-projects.css',
})
export class NoProjects {}
