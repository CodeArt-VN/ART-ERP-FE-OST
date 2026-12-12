import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { NavController, ModalController, NavParams, LoadingController, AlertController } from '@ionic/angular/lazy';
import { PageBase } from 'src/app/page-base';
import { ActivatedRoute } from '@angular/router';
import { EnvService } from 'src/app/services/core/env.service';
import { BRA_BranchProvider, OST_FunctionalMatrixProvider } from 'src/app/services/static/services.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { lib } from 'src/app/services/static/global-functions';

@Component({
	selector: 'app-branch-detail',
	templateUrl: './branch-detail.page.html',
	styleUrls: ['./branch-detail.page.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class BranchDetailPage extends PageBase {
	formGroup: FormGroup;
	typeList = [
		// {Id: 111, Name: 'Tổng công ty / Công ty'},
		// {Id: 112, Name: 'Chi nhánh (đơn vị trực thuộc tổng công ty)'},
		// {Id: 113, Name: 'Văn phòng / trung tâm (đơn vị trực thuộc của chi nhánh / công ty)'},
		// {Id: 114, Name: 'Phòng ban (đơn vị trực thuộc của 0,1,2)'},
		// {Id: 115, Name: 'Kho hàng / Phân xưởng (đơn vị trực thuộc của 0,1,2)'},
		// {Id: 116, Name: 'Nhóm/Tổ/Đội (trực thuộc của 3,4)'},
		// {Id: 119, Name: 'Chức danh'},
	];
	functionalMatrixList = [];
	constructor(
		public pageProvider: BRA_BranchProvider,
		public env: EnvService,
		public navCtrl: NavController,
		public route: ActivatedRoute,
		public functionalMatrixProvider: OST_FunctionalMatrixProvider,
		public modalController: ModalController,
		public alertCtrl: AlertController,
		public navParams: NavParams,
		public formBuilder: FormBuilder,
		public cdr: ChangeDetectorRef,
		public loadingController: LoadingController
	) {
		super();
		this.pageConfig.isDetailPage = true;
		this.id = this.route.snapshot.paramMap.get('id');
		this.buildForm();
	}
	buildForm() {
		this.formGroup = this.formBuilder.group({
			IDParent: [''],
			Type: ['', Validators.required],
			Id: [''],
			Code: [''],
			Name: ['', Validators.required],
			ShortName: [''],
			Remark: [''],
			Email: [''],
			Fax: [''],
			Phone: [''],
			Phone2: [''],
			Address: [''],
			BusinessRegistrationNumber: [''],
			IssueDate: [''],
			IssuedBy: [''],
			TaxCode: [''],
			IDAdministrationManager: [''],
			IDSpecializedManagement: [''],
			Sort: [''],
			Website: [''],
			BankAccount: [''],
			TemplateHeader: [''],
			TemplateFooter: [''],
			TemplateConfig: [''],
			LogoURL: [''],
			BannerURL: [''],
			ImageURL: [''],
			BackgroundColor: [''],
			IsHeadOfDepartment: [''],
			IsDisabled: new FormControl({ value: '', disabled: true }),
			IsDeleted: new FormControl({ value: '', disabled: true }),
			CreatedBy: new FormControl({ value: '', disabled: true }),
			CreatedDate: new FormControl({ value: '', disabled: true }),
			ModifiedBy: new FormControl({ value: '', disabled: true }),
			ModifiedDate: new FormControl({ value: '', disabled: true }),
		});
	}
	branchList = [];
	preLoadData() {
		if (this.pageConfig.canEditBranch) {
			this.pageConfig.canEdit = true;
		}

		this.env.getType('OST').then((data) => {
			this.typeList = data;
		});

		if (this.navParams) {
			this.branchList = lib.cloneObject(this.navParams.data.items);
			//this.branchList = JSON.parse(JSON.stringify(this.navParams.data.items));
			// this.branchList.forEach((i) => {
			// 	let prefix = '';
			// 	for (let j = 1; j < i.level; j++) {
			// 		prefix += '- ';
			// 	}
			// 	i.Name = prefix + i.Name;
			// });
			this.item = JSON.parse(JSON.stringify(this.navParams.data.item));
			this.id = this.navParams.data.id;

			if (this.pageConfig.canEdit || this.pageConfig.canEditBranch) {
				this.formGroup.enable();
			}

			// this.removeCurrentNode();
			this.cdr.detectChanges();
			this.loadedData();
		}
	}

	loadedData() {
		this.items.forEach((i) => {
			i.IssueDate = i.IssueDate ? lib.dateFormat(i.IssueDate, 'yyyy-mm-dd') : '';
		});
		super.loadedData();
		if (!this.item.Id) {
			this.formGroup.get('IDParent').markAsDirty();
		}
	}

	// removeCurrentNode() {
	// 	let currentItem = this.branchList.find((i) => i.Id == this.id);
	// 	if (currentItem) {
	// 		currentItem.flag = true;
	// 		lib.markNestedNode(this.branchList, this.id);
	// 	}
	// }
	savedState = false;
	async saveChange(isContinue?: any) {
		this.saveChange2().then((res: any) => {
			this.savedState = true;
			if (isContinue) {
				this.buildForm();
				this.formGroup.get('IDParent').setValue(res.IDParent);
				this.formGroup.get('IDParent').markAsDirty();
				this.item = null;
				this.loadedData();
			} else {
				this.modalController.dismiss(this.savedState);
			}
		});
	}
	segmentView = 's1';
	segmentChange(e) {
		this.segmentView = e.detail.value;
		if (this.segmentView == 's2') {
			this.env.showLoading('Please wait for a few moments', this.functionalMatrixProvider.read({ IDBranch: this.id })).then((res: any) => {
				this.functionalMatrixList = res.data;
				console.log(this.functionalMatrixList);
			});
		}
	}

	//TODO: Remove empty functions
	showSpinner = false;
}
