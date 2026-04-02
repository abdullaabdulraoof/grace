import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AddDriver } from "./add-driver/add-driver";
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { DriverService } from '../../../services/drivers';
import { UpdateDriver } from "./update-driver/update-driver";
import { ViewDriver } from "./view-driver/view-driver";

@Component({
  selector: 'app-drivers',
  standalone: true,
  imports: [CommonModule, AddDriver, ReactiveFormsModule, UpdateDriver, ViewDriver],
  templateUrl: './drivers.html',
  styleUrls: ['./drivers.css'],
})
export class Drivers {
  ShowAddModel = false;
  ShowUpadateModel = false;
  ShowViewModel = false;
  selectedDrivers: any = null;
  selectedDriverId: string | null = null;

  drivers: any[] = [];
  filteredDrivers: any[] = [];
  paginatedDrivers: any[] = [];

  searchForm!: FormGroup;

  currentPage = 1;
  itemsPerPage = 5;
  totalPages = 0;

  constructor(private fb: FormBuilder, private driverService: DriverService) { }
  ngOnInit() {
    this.searchForm = this.fb.group({
      searchTerm: '',
      category: '',
    });
    this.loadDrivers();

    this.searchForm.valueChanges.subscribe(() => {
      this.applyFilters();
    });
  }

  currentFilter = 'All';

  setFilter(filter: string) {
    this.currentFilter = filter;
    // Map 'All' to empty string for the form
    const categoryValue = filter === 'All' ? '' : filter;
    this.searchForm.patchValue({ category: categoryValue });
  }

  loadDrivers() {
    this.driverService.getDrivers().subscribe({
      next: (res) => {
        this.drivers = res;
        this.applyFilters();
      },
      error: (err) => console.error('Error fetching drivers:', err),
    });
  }

  /** ✅ Apply filters and refresh pagination */
  applyFilters(): void {
    const { searchTerm, category } = this.searchForm.value;
    let filtered = [...this.drivers];

    // 🔍 Search by name/contact/address
    if (searchTerm?.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name?.toLowerCase().includes(term) ||
          c.contact?.toLowerCase().includes(term) ||
          c.address?.toLowerCase().includes(term)
      );
    }

    // 🎯 Filter by category
    if (category) {
      filtered = filtered.filter((c) => c.status === category);
    }

    this.filteredDrivers = filtered;
    this.totalPages = Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
    this.changePage(1); // show first page after filter
  }

  /** ✅ Pagination handler */
  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;

    const start = (page - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;

    // slice filtered data for the current page
    this.paginatedDrivers = this.filteredDrivers.slice(start, end);
  }

  //add Driver
  addDriver(driver: any) {
    this.driverService.addDriver(driver).subscribe({
      next: () => {
        this.ShowAddModel = false;
        this.loadDrivers();
        console.log(driver);
      },
      error: (err) => {
        console.log('Error add Driver:', err);
      },
    });
  }

  deleteDriver(id: string) {
    if (confirm('Are you sure you want to delete this driver?')) {
      this.driverService.deleteDriver(id).subscribe({
        next: () => this.loadDrivers(),
        error: (err) => console.error('Error deleting customer:', err),
      });
    }
  }

  editDriver(driver: any) {
    this.selectedDrivers = driver;
    this.ShowUpadateModel = true;
  }

  updateDriver(updated: any) {
    this.driverService.updateDriver(updated._id, updated).subscribe({
      next: () => {
        this.ShowUpadateModel = false;
        this.loadDrivers();
      },
      error: (err) => console.error('Error updating driver:', err),
    });
  }

  viewDriver(driverId: string) {
    this.selectedDriverId = driverId;
    this.ShowViewModel = true;
  }

  closeModal() {
    this.ShowViewModel = false;
  }


  onDriverSaved(event: any) {
    console.log('Driver saved:', event);
    this.ShowAddModel = false;  // close modal
    this.loadDrivers();         // ✅ refresh list instantly
  }







}
