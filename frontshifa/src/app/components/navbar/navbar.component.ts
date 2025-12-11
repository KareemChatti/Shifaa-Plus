import { Component, EventEmitter, HostListener, OnInit, Output } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  searchQuery: string = '';
  showSignUpDropdown: boolean = false;
  showSignInDropdown: boolean = false;
  @Output() searchEvent = new EventEmitter<string>();
  get showDropdown(): boolean {
    return this.showSignUpDropdown;
  }

  constructor(private router: Router) { }

  ngOnInit() {
    const doc = document;
    const menuOpen = doc.querySelector(".menu");
    const menuClose = doc.querySelector(".close");
    const overlay = doc.querySelector(".overlay");

    if (menuOpen && menuClose && overlay) {
      menuOpen.addEventListener("click", () => overlay.classList.add("overlay--active"));
      menuClose.addEventListener("click", () => overlay.classList.remove("overlay--active"));
    }
  }
  toggleDropdown(): void {
    this.toggleSignUpDropdown();
  }

  toggleSignUpDropdown(): void {
    this.showSignUpDropdown = !this.showSignUpDropdown;
    if (this.showSignInDropdown) {
      this.showSignInDropdown = false;
    }
  }

  toggleSignInDropdown(): void {
    this.showSignInDropdown = !this.showSignInDropdown;
    if (this.showSignUpDropdown) {
      this.showSignUpDropdown = false;
    }
  }

  signUpPatient(): void {
    this.router.navigate(['/patient-signup']);
    this.showSignUpDropdown = false;
  }

  signUpDoctor(): void {
    this.router.navigate(['/doctor-first-sign-up']);
    this.showSignUpDropdown = false;
  }

  signInPatient(): void {
    this.router.navigate(['/patient-signin']);
    this.showSignInDropdown = false;
  }

  signInDoctor(): void {
    this.router.navigate(['/doctor-first-sign-in']);
    this.showSignInDropdown = false;
  }

  onSearch() {
    this.searchEvent.emit(this.searchQuery);
  }

  @HostListener('document:click', ['$event'])
  onClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.signin-dropdown') && !target.closest('.signup-dropdown')) {
      this.showSignInDropdown = false;
      this.showSignUpDropdown = false;
    }
  }
}