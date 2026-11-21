import { Component } from '@angular/core';
import { NavController, ModalController, AlertController, LoadingController, PopoverController } from '@ionic/angular';
import { EnvService } from 'src/app/services/core/env.service';
import { PageBase } from 'src/app/page-base';
import { lib } from 'src/app/services/static/global-functions';
import { BRA_BranchProvider } from 'src/app/services/static/services.service';
import { BranchDetailPage } from '../branch-detail/branch-detail.page';
import { NavigationExtras, Router } from '@angular/router';
import { PopoverPage } from '../../SYS/popover/popover.page';

@Component({
	selector: 'app-branch',
	templateUrl: 'branch.page.html',
	styleUrls: ['branch.page.scss'],
	standalone: false,
})
export class BranchPage extends PageBase {
	itemsState: any = [];
	isAllRowOpened = true;
	noCheckDirty = false;

	constructor(
		public pageProvider: BRA_BranchProvider,
		public popoverCtrl: PopoverController,
		public router: Router,
		public modalController: ModalController,
		public alertCtrl: AlertController,
		public loadingController: LoadingController,
		public env: EnvService,
		public navCtrl: NavController
	) {
		super();
		this.query.Take = 5000;
		this.query.AllChildren = true;
		this.query.AllParent = true;
	}

	loadedData(event) {
		this.items.forEach((i) => {
			this.getBranchType(i);
			i.AdministrationManager = lib.getAttrib(i.IDAdministrationManager, this.items);
		});

		this.rebuildItemsState();
		super.loadedData(event);
	}

	/** List UI binds itemsState (tree), not items — keep them in sync after delete/archive. */
	removeSelectedItems() {
		const ids = new Set((this.selectedItems || []).map((i) => i?.Id).filter((id) => id != null));
		this.items = this.items.filter((x) => !ids.has(x?.Id));
		this.selectedItems = [];
		this.rebuildItemsState();
	}

	onListItemsPatched() {
		this.items.forEach((i) => this.getBranchType(i));
		this.rebuildItemsState();
	}

	enrichListItem(row: any) {
		if (row) this.getBranchType(row);
		return row;
	}

	rebuildItemsState() {
		this.buildFlatTree(this.items, this.itemsState, this.isAllRowOpened).then((resp: any) => {
			this.itemsState = resp;
		});
	}

	getBranchType(branch) {
		if (branch.Type == 'Company') {
			branch.Icon = 'city';
		} else if (branch.Type == 'Branch') {
			branch.Icon = 'landmark';
		} else if (branch.Type == 'OfficeCenter') {
			branch.Icon = 'business';
		} else if (branch.Type == 'Department') {
			branch.Icon = 'sitemap';
		} else if (branch.Type == 'Warehouse') {
			branch.Icon = 'warehouse';
		} else if (branch.Type == 'Team') {
			branch.Icon = 'people';
		} else if (branch.Type == 'TitlePosition') {
			branch.Icon = 'user-tie';
		} else {
			branch.Icon = '';
		}
	}
	printQRCode() {
		let query = { Id: this.selectedItems.map((d) => d.Id) };
		this.env
			.showLoading('Please wait for a few moments', this.pageProvider.commonService.connect('GET', 'BRA/Branch/getStaticPaymentQRCode', query).toPromise())
			.then((resp: any) => {
				if (resp) {
					console.log(resp);
					let navigationExtras: NavigationExtras = {
						state: resp.map((m) => {
							return {
								line1: m.PaymentDetail,
								line2: m.Name,
								qrCode: m.QRCode,
							};
						}),
					};
					this.nav('/qr-code-label', 'forward', navigationExtras);
				}
			})
			.catch((err) => {
				console.log(err);
				if (err.message != null) this.env.showMessage(err.message, 'danger');
				else this.env.showMessage('Can not create the code, please check again', 'danger');
			});
	}

	toggleRowAll() {
		this.isAllRowOpened = !this.isAllRowOpened;
		this.itemsState.forEach((i) => {
			i.showdetail = !this.isAllRowOpened;
			this.toggleRow(this.itemsState, i, true);
		});
	}

	async showModal(i) {
		this.lastIDParent = i.IDParent;
		const modal = await this.modalController.create({
			component: BranchDetailPage,
			componentProps: {
				items: this.itemsState,
				item: i,
				id: i.Id,
			},
			cssClass: 'modal90',
		});
		await modal.present();
		// Save already publishListUpsert → applyListEvent + onListItemsPatched.
		// Full refresh here can leave the tree showing only the edited row.
		await modal.onWillDismiss();
	}

	lastIDParent = this.env.selectedBranch;
	add() {
		let newItem = {
			Id: 0,
			IDParent: this.lastIDParent,
		};
		this.showModal(newItem);
	}

	async changeBranch(ev: any) {
		if (0 && !this.pageConfig.canChangeBranch) {
			return;
		}
		let popover = await this.popoverCtrl.create({
			component: PopoverPage,
			componentProps: {
				popConfig: {
					isShowBranchSelect: true,
					submitButtonLabel: 'Select unit...',
				},
			},
			event: ev,
			cssClass: 'w300',
			translucent: true,
		});
		popover.onDidDismiss().then((result: any) => {
			if (result.data) {
				this.pageProvider.commonService
					.connect('GET', 'BRA/Branch/MoveBranch', {
						Ids: this.selectedItems.map((m) => m.Id),
						IDBranch: result.data.branch.Id,
					})
					.toPromise()
					.then((_) => {
						this.env.showMessage('Unit changed', 'success');
						this.refresh();
					});
			}
		});
		return await popover.present();
	}
}
