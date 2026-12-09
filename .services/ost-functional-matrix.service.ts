import { Injectable } from '@angular/core';
import { OST_FunctionalMatrixProvider } from 'src/app/services/static/services.service';

@Injectable({ providedIn: 'root' })
export class OST_FunctionalMatrixService extends OST_FunctionalMatrixProvider {
	postItems(objPost: any) {
		return this.commonService.connect('POST', 'OST/FunctionalMatrix/PostItems', objPost).toPromise();
	}
}
