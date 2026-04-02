import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './components/shared/toast/toast';
import { SplashScreenComponent } from './components/shared/splash-screen/splash-screen';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastComponent, SplashScreenComponent, NgIf],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('Grace');
  showSplash = true;

  onSplashFinished() {
    this.showSplash = false;
  }
}
