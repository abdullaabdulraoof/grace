import { Component, OnInit, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-splash-screen',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './splash-screen.html',
    styleUrls: ['./splash-screen.css']
})
export class SplashScreenComponent implements OnInit {
    @Input() duration = 3000; // Duration in ms
    @Output() animationFinished = new EventEmitter<void>();

    showCheck = false;
    opacityChange = 1;
    splashTransition: string | undefined;

    isExiting = false;

    ngOnInit() {
        setTimeout(() => {
            this.exit();
        }, this.duration);
    }

    exit() {
        if (this.isExiting) return;
        this.isExiting = true;
        setTimeout(() => {
            this.animationFinished.emit();
        }, 800); // Match CSS transition duration
    }
}
