import { DurableObject } from 'cloudflare:workers';
import { createPersonalFunding } from './personal-funding.js';

export class PersonalFundingIntent extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.processFunding = createPersonalFunding(ctx.storage);
  }

  async fund(input, origin, signature) {
    try {
      return {status:200,result:await this.processFunding(input,origin,signature)};
    } catch (error) {
      return {status:error.status || 503, result:{
        error:error.status ? error.message : 'Payment verification is unavailable. Check the same intent again.'
      }};
    }
  }
}
