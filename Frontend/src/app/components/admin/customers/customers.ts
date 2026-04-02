import { CustomerService } from './../../../services/customer';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AddCustomer } from './add-customer/add-customer';
import { UpdateCustomer } from './update-customer/update-customer';
import { ReactiveFormsModule,FormBuilder, FormGroup } from '@angular/forms';


@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, AddCustomer, UpdateCustomer,ReactiveFormsModule],
  templateUrl: './customers.html',
  styleUrls: ['./customers.css']
})
export class Customers {
  showAddModal = false;
  showUpdateModal = false;
  selectedCustomer: any = null;
  customers:any[]=[]
filteredCustomers: any[] = [];
  paginatedCustomers: any[] = [];

  searchForm!: FormGroup;



  // Pagination
  currentPage = 1;
  itemsPerPage = 5;
  totalPages = 0;

  constructor(private fb: FormBuilder,private customerService: CustomerService) {}
ngOnInit() {

this.searchForm = this.fb.group({
      searchTerm: [''],
      category: ['']
    });

    this.loadCustomers();

// Apply filters whenever form changes
    this.searchForm.valueChanges.subscribe(() => {
      this.applyFilters();
    });
  }

  /** ✅ Load all customers from backend */
loadCustomers() {
  this.customerService.getCustomers().subscribe({
    next: (data) => {
      this.customers = data;
      this.applyFilters(); // call after data fully loaded
    },
    error: (err) => console.error('Error fetching customers:', err)
  });
}

/** ✅ Apply filters and refresh pagination */
applyFilters(): void {
  const { searchTerm, category } = this.searchForm.value;
  let filtered = [...this.customers];

  // 🔍 Search by name/contact/pickup/destination
  if (searchTerm?.trim()) {
    const term = searchTerm.toLowerCase();
    filtered = filtered.filter(c =>
      c.name?.toLowerCase().includes(term) ||
      c.contact?.toLowerCase().includes(term) ||
      c.pickup?.toLowerCase().includes(term) ||
      c.destination?.toLowerCase().includes(term)
    );
  }

  // 🎯 Filter by vehicle type
  if (category) {
    filtered = filtered.filter(c => c.vehicleType === category);
  }

  this.filteredCustomers = filtered;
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
  this.paginatedCustomers = this.filteredCustomers.slice(start, end);
}


  /** ✅ Add new customer */
  addCustomer(customer: any) {
    this.customerService.addCustomer(customer).subscribe({
      next: () => {
        this.showAddModal = false;
        this.loadCustomers();
console.log(customer);

      },
      error: (err) => console.error('Error adding customer:', err)
    });
  }

  /** ✅ Open update modal */
  updateCustomer(customer: any) {
    this.selectedCustomer = { ...customer };
    this.showUpdateModal = true;
  }

  /** ✅ Save updated customer */
  saveUpdatedCustomer(updated: any) {
    this.customerService.updateCustomer(updated._id, updated).subscribe({
      next: () => {
        this.showUpdateModal = false;
        this.loadCustomers();
      },
      error: (err) => console.error('Error updating customer:', err)
    });
  }

  /** ✅ Delete customer */
  deleteCustomer(id: string) {
    if (confirm('Are you sure you want to delete this customer?')) {
      this.customerService.deleteCustomer(id).subscribe({
        next: () => this.loadCustomers(),
        error: (err) => console.error('Error deleting customer:', err)
      });
    }
  }
}
