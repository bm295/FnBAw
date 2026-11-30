import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MenuItem } from '../menu/menu.model';
import { OrderSync } from './order-sync';
@Component({standalone:true,imports:[CommonModule,FormsModule],template:`
<h1>Orders</h1><p>Orders are saved locally before synchronization.</p>
<p>{{message}} {{sync.error()}}</p>
@for (item of items; track item.id) {
  <div>{{item.name}} — {{item.price | number:'1.2-2'}}
  <input type="number" min="0" max="999" [(ngModel)]="quantities[item.id]" aria-label="Quantity"></div>
}
<button (click)="save()" [disabled]="saving">Save order</button>
<button (click)="sync.sync()">Sync now</button>
<h2>Local queue ({{sync.queue().length}})</h2>
@for (order of sync.queue(); track order.clientOrderId) {
  <p>{{order.orderedAtUtc | date:'medium'}} — {{order.status}} — {{order.error || ''}}</p>
}
`})
export class OrderPage implements OnInit {
  sync = inject(OrderSync);
  items:MenuItem[]=[]; quantities:Record<number,number>={}; saving=false; message='';
  async ngOnInit() {
    try { this.items=(await this.sync.menu()).filter(x=>x.isAvailable); }
    catch { this.message='Menu cache unavailable.'; }
  }
  async save() {
    if(this.saving) return;
    const lines=this.items.filter(x=>this.quantities[x.id]>0).map(x=>({menuItemId:x.id,menuItemName:x.name,unitPrice:x.price,quantity:this.quantities[x.id]}));
    if(!lines.length || lines.some(x=>!Number.isInteger(x.quantity)||x.quantity>999)) { this.message='Enter valid quantities.'; return; }
    this.saving=true;
    try { await this.sync.enqueue(lines); this.quantities={}; this.message='Order saved locally.'; }
    catch { this.message='Order not saved. Check local storage.'; }
    finally { this.saving=false; }
  }
}