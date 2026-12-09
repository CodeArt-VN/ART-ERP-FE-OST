import { Injectable } from '@angular/core';
import { BRA_BranchProvider } from 'src/app/services/static/services.service';

@Injectable({ providedIn: 'root' })
export class BRA_BranchService extends BRA_BranchProvider {
	getStaticPaymentQRCode(query: any) {
		return this.commonService.connect('GET', 'BRA/Branch/getStaticPaymentQRCode', query).toPromise();
	}

	moveBranch(query: any) {
		return this.commonService.connect('GET', 'BRA/Branch/MoveBranch', query).toPromise();
	}
}
