import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { MenuIndex, MenuItem } from '../menu/menu.model';
export interface OrderLine { menuItemId: number; menuItemName: string; quantity: number; unitPrice: number }
export interface PendingOrder { clientOrderId: string; orderedAtUtc: string; lines: OrderLine[]; status: 'pending' | 'blocked'; error?: string }
@Injectable({providedIn:'root'})
export class OrderSync {
  private http = inject(HttpClient);
  private db = new Promise<IDBDatabase>((resolve,reject) => {
    const r = indexedDB.open('fnb-order-sync',1);
    r.onupgradeneeded = () => { r.result.createObjectStore('orders',{keyPath:'clientOrderId'}); r.result.createObjectStore('cache'); };
    r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
  });
  readonly queue = signal<PendingOrder[]>([]);
  readonly error = signal('');
  private running = false;
  constructor() {
    window.addEventListener('online', () => void this.sync());
    setInterval(() => void this.sync(),15000);
    void this.sync();
  }
  private async store<T>(name:string, mode:IDBTransactionMode, action:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T> {
    const db = await this.db;
    return new Promise((resolve,reject) => {
      const tx = db.transaction(name,mode); const req = action(tx.objectStore(name));
      tx.oncomplete = () => resolve(req.result); tx.onabort = () => reject(tx.error); tx.onerror = () => reject(tx.error);
    });
  }
  async menu():Promise<MenuItem[]> {
    try {
      const data = await firstValueFrom(this.http.get<MenuIndex>('/api/menu').pipe(timeout(8000)));
      await this.store('cache','readwrite',s=>s.put(data.menuItems,'menu'));
      return data.menuItems;
    } catch { return (await this.store('cache','readonly',s=>s.get('menu'))) ?? []; }
  }
  async enqueue(lines:OrderLine[]) {
    const order:PendingOrder = {clientOrderId:crypto.randomUUID(),orderedAtUtc:new Date().toISOString(),lines,status:'pending'};
    await this.store('orders','readwrite',s=>s.add(order));
    await this.refresh(); void this.sync();
  }
  private async refresh() {
    this.queue.set(await this.store('orders','readonly',s=>s.getAll()));
  }
  async sync() {
    if (this.running) return;
    this.running = true;
    try {
      await this.refresh();
      for (const order of [...this.queue()].sort((a,b)=>a.orderedAtUtc.localeCompare(b.orderedAtUtc))) {
        if (order.status === 'blocked') continue;
        if (!navigator.onLine) break;
        try {
          const {clientOrderId,orderedAtUtc,lines} = order;
          await firstValueFrom(this.http.post('/api/orders/sync',{clientOrderId,orderedAtUtc,lines}).pipe(timeout(10000)));
          await this.store('orders','readwrite',s=>s.delete(clientOrderId));
        } catch (e) {
          if (e instanceof HttpErrorResponse && [400,409,422].includes(e.status)) {
            await this.store('orders','readwrite',s=>s.put({...order,status:'blocked',error:'Server rejected order: '+e.status}));
          } else { break; }
        }
      }
      await this.refresh(); this.error.set('');
    } catch { this.error.set('Local order storage unavailable.'); }
    finally { this.running = false; }
  }
}