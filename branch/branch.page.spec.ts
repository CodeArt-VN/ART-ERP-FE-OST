import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AlertController, IonicModule, LoadingController, ModalController, NavController, PopoverController } from '@ionic/angular/lazy';
import { EnvService } from 'src/app/services/core/env.service';
import { HistoryService } from 'src/app/services/custom/history.service';
import { BRA_BranchProvider } from 'src/app/services/static/services.service';
import { BranchPage } from './branch.page';

describe('BranchPage', () => {
	let component: BranchPage;
	let fixture: ComponentFixture<BranchPage>;
	let modalController: jasmine.SpyObj<ModalController>;

	beforeEach(async () => {
		modalController = jasmine.createSpyObj('ModalController', ['create']);

		await TestBed.configureTestingModule({
			declarations: [BranchPage],
			imports: [IonicModule.forRoot()],
			providers: [
				{ provide: BRA_BranchProvider, useValue: {} },
				{ provide: PopoverController, useValue: jasmine.createSpyObj('PopoverController', ['create']) },
				{ provide: Router, useValue: {} },
				{ provide: ModalController, useValue: modalController },
				{ provide: AlertController, useValue: {} },
				{ provide: LoadingController, useValue: {} },
				{
					provide: EnvService,
					useValue: {
						selectedBranch: 1,
						selectedBranchAndChildren: '1',
					},
				},
				{ provide: NavController, useValue: {} },
				{ provide: HistoryService, useValue: {} },
			],
		})
			.overrideComponent(BranchPage, { set: { template: '', styles: [] } })
			.compileComponents();

		fixture = TestBed.createComponent(BranchPage);
		component = fixture.componentInstance;
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('should not preset query.Id (common already scopes by IDBranch)', () => {
		expect(component.query.Id).toBeUndefined();
	});

	it('showModal should not full-refresh on dismiss (list syncs via publishListUpsert)', async () => {
		const modal = {
			present: jasmine.createSpy('present').and.resolveTo(undefined),
			onWillDismiss: jasmine.createSpy('onWillDismiss').and.resolveTo({ data: true }),
		};
		modalController.create.and.resolveTo(modal as any);
		spyOn(component, 'refresh');

		await component.showModal({ Id: 1, IDParent: 0 });

		expect(modal.present).toHaveBeenCalled();
		expect(modal.onWillDismiss).toHaveBeenCalled();
		expect(component.refresh).not.toHaveBeenCalled();
	});

	it('enrichListItem should set branch Icon', () => {
		const row: any = { Type: 'Department' };
		expect(component.enrichListItem(row).Icon).toBe('sitemap');
	});

	it('should default to all rows opened', () => {
		expect(component.isAllRowOpened).toBe(true);
	});

	it('toggleRowAll should flip isAllRowOpened and call toggleRow for each itemsState node', () => {
		const toggleSpy = spyOn(component, 'toggleRow');
		component.itemsState = [{ Id: 1 }, { Id: 2 }];
		component.isAllRowOpened = true;

		component.toggleRowAll();

		expect(component.isAllRowOpened).toBe(false);
		expect(toggleSpy).toHaveBeenCalledTimes(2);
		expect(component.itemsState.every((i) => i.showdetail === true)).toBe(true);
	});

	it('getBranchType should map Type to Icon', () => {
		const branch: any = { Type: 'Warehouse' };
		component.getBranchType(branch);
		expect(branch.Icon).toBe('warehouse');
	});

	it('removeSelectedItems should drop rows from items and rebuild itemsState', async () => {
		component.items = [
			{ Id: 1, Name: 'Keep' },
			{ Id: 2, Name: 'Remove' },
		];
		component.selectedItems = [component.items[1]];
		component.itemsState = [...component.items];
		spyOn(component, 'buildFlatTree').and.callFake((items) => Promise.resolve([...items]));

		component.removeSelectedItems();
		await Promise.resolve();

		expect(component.items.map((i) => i.Id)).toEqual([1]);
		expect(component.selectedItems).toEqual([]);
		expect(component.itemsState.map((i) => i.Id)).toEqual([1]);
	});

	it('onListItemsPatched should rebuild tree so all expanded rows stay visible', async () => {
		const root: any = { Id: 1, IDParent: null, Name: 'Root', Sort: 1 };
		const child: any = { Id: 2, IDParent: 1, Name: 'Child', Sort: 1 };
		component.items = [root, child];
		component.isAllRowOpened = true;
		component.itemsState = [];
		await component.rebuildItemsState();
		expect(component.itemsState.filter((r) => r.show !== false).map((r) => r.Id)).toEqual([1, 2]);

		// Simulate upsert replacing the child object (publishListUpsert → applyListEvent)
		component.items = [root, { ...child, Name: 'Child-edited' }];
		component.onListItemsPatched();
		await Promise.resolve();

		expect(component.itemsState.filter((r) => r.show !== false).map((r) => r.Id)).toEqual([1, 2]);
		expect(component.itemsState.find((r) => r.Id === 2).Name).toBe('Child-edited');
	});

	it('onListItemsPatched should show newly created child even if parent was collapsed', async () => {
		const root: any = { Id: 1, IDParent: null, Name: 'Root', Sort: 1 };
		const child: any = { Id: 2, IDParent: 1, Name: 'Child', Sort: 1 };
		component.items = [root, child];
		component.isAllRowOpened = true;
		component.itemsState = [];
		await component.rebuildItemsState();
		component.itemsState.find((r) => r.Id === 1).showdetail = false;
		component.itemsState.find((r) => r.Id === 2).show = false;

		const created: any = { Id: 3, IDParent: 1, Name: 'Created', Sort: 2, Type: 'Team' };
		component.items = [root, child, created];
		component.onListItemsPatched();
		await Promise.resolve();

		expect(component.itemsState.find((r) => r.Id === 1).showdetail).toBe(true);
		expect(component.itemsState.find((r) => r.Id === 3).show).toBe(true);
		expect(component.itemsState.find((r) => r.Id === 3).Icon).toBe('people');
		expect(component.itemsState.filter((r) => r.show !== false).map((r) => r.Id)).toEqual([1, 2, 3]);
	});
});
