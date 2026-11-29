import {useId} from 'react';
import {loadingFlaskSvg} from './flaskLoading.mjs';
export default function LoadingFlask(){
 const id='loading-flask-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 return <span className="loading-flask" aria-hidden="true" dangerouslySetInnerHTML={{__html:loadingFlaskSvg(id)}}/>;
}
