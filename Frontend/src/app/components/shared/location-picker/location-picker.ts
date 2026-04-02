import { Component, EventEmitter, Output, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';

@Component({
    selector: 'app-location-picker',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './location-picker.html',
    styleUrls: ['./location-picker.css']
})
export class LocationPickerComponent implements OnInit, AfterViewInit, OnDestroy {
    @Output() locationSelected = new EventEmitter<string>();
    @Output() close = new EventEmitter<void>();

    private map!: L.Map;
    private marker!: L.Marker;
    searchQuery: string = '';
    searchResults: any[] = [];
    selectedLat: number | null = null;
    selectedLng: number | null = null;
    isSearching: boolean = false;
    locationPermissionDenied: boolean = false;

    constructor() { }

    ngOnInit() { }

    ngAfterViewInit() {
        this.initMap();
        // Ask for location permission immediately to auto-center
        setTimeout(() => {
            this.getCurrentLocation();
        }, 500);
    }

    ngOnDestroy() {
        if (this.map) {
            this.map.remove();
        }
    }

    private initMap() {
        // Default center: India (Kochi as requested in other contexts, but doc says India)
        const kochi: L.LatLngExpression = [9.9312, 76.2673];
        this.map = L.map('map', {
            center: kochi,
            zoom: 13
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(this.map);

        // Initial marker at center
        this.marker = L.marker(kochi, { draggable: true }).addTo(this.map);
        this.updateCoordinates(kochi[0], kochi[1]);

        this.map.on('click', (e: L.LeafletMouseEvent) => {
            const { lat, lng } = e.latlng;
            this.setMarkerPosition(lat, lng);
            this.reverseGeocode(lat, lng);
        });

        this.marker.on('dragend', (e) => {
            const { lat, lng } = e.target.getLatLng();
            this.updateCoordinates(lat, lng);
            this.reverseGeocode(lat, lng);
        });

        // Fix for Leaflet marker icon not showing - use CDN (Orange markers for Grace theme)
        const iconDefault = L.icon({
            iconRetinaUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
        L.Marker.prototype.options.icon = iconDefault;

        // Sometimes the map doesn't render correctly in modals, invalidate size
        setTimeout(() => {
            this.map.invalidateSize();
        }, 200);
    }

    private setMarkerPosition(lat: number, lng: number) {
        this.marker.setLatLng([lat, lng]);
        this.updateCoordinates(lat, lng);
        this.map.panTo([lat, lng]);
    }

    private updateCoordinates(lat: number, lng: number) {
        this.selectedLat = lat;
        this.selectedLng = lng;
    }

    private reverseGeocode(lat: number, lng: number) {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
        fetch(url)
            .then(res => res.json())
            .then(data => {
                if (data && data.display_name) {
                    this.searchQuery = data.display_name;
                }
            })
            .catch(err => console.error('Reverse geocode error:', err));
    }

    getCurrentLocation() {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            return;
        }

        this.isSearching = true;
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                this.setMarkerPosition(latitude, longitude);
                this.map.setZoom(17);

                // Reverse Geocode to get the address and show it in the search bar
                const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
                fetch(url)
                    .then(res => res.json())
                    .then(data => {
                        if (data && data.display_name) {
                            this.searchQuery = data.display_name;
                        }
                    })
                    .finally(() => {
                        this.isSearching = false;
                    });
            },
            (error) => {
                this.isSearching = false;
                console.warn('Geolocation error:', error);
                if (error.code === error.PERMISSION_DENIED) {
                    this.locationPermissionDenied = true;
                    // Provide a slight delay before showing the tip in UI
                } else {
                    alert('Could not determine your device location. Please search manually.');
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }

    searchLocation() {
        if (!this.searchQuery.trim()) return;

        this.isSearching = true;
        this.searchResults = [];

        const bounds = this.map.getBounds();
        const west = bounds.getWest();
        const south = bounds.getSouth();
        const east = bounds.getEast();
        const north = bounds.getNorth();
        const viewbox = `${west},${north},${east},${south}`;

        // Added bounded=1 to strictly prefer current view area when relevant
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(this.searchQuery)}&limit=10&countrycodes=in&addressdetails=1&viewbox=${viewbox}&bounded=0`;

        fetch(url)
            .then(response => response.json())
            .then(data => {
                if (data && data.length > 0) {
                    // SMART SORTING: If user searches for a city like "Kottayam", 
                    // prioritize administrative/city centers over specific buildings/shops.
                    const sortedData = [...data].sort((a, b) => {
                        const priorities = ['city', 'town', 'administrative', 'village', 'municipality'];
                        const aPriority = priorities.includes(a.type) || priorities.includes(a.class) ? 0 : 1;
                        const bPriority = priorities.includes(b.type) || priorities.includes(b.class) ? 0 : 1;
                        if (aPriority !== bPriority) return aPriority - bPriority;
                        return parseFloat(b.importance) - parseFloat(a.importance); // Then use Nominatim's importance score
                    });

                    this.searchResults = sortedData;
                    this.selectResult(sortedData[0]);
                } else {
                    alert('No locations found in India. Please try a more specific area name.');
                }
                this.isSearching = false;
            })
            .catch(err => {
                console.error('Search error:', err);
                this.isSearching = false;
                alert('Search failed. Please check your internet connection.');
            });
    }

    selectResult(result: any) {
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        this.setMarkerPosition(lat, lng);
        this.map.setZoom(18);
        this.searchQuery = result.display_name;
        this.searchResults = [];
    }

    confirmSelection() {
        if (this.selectedLat !== null && this.selectedLng !== null) {
            /** 
             * OFFICIAL GOOGLE MAPS URL API (Most Accurate)
             * Using query=lat,lng with api=1 is the most precise way to communicate a point 
             * to the Google Maps app/website.
             */
            const googleMapsLink = `https://www.google.com/maps/search/?api=1&query=${this.selectedLat},${this.selectedLng}`;
            this.locationSelected.emit(googleMapsLink);
        }
    }

    onClose() {
        this.close.emit();
    }
}
