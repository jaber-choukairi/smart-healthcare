import { Component, computed, input } from '@angular/core';
import { Icone } from './icone';

export type TypeMessage = 'succes' | 'erreur' | 'avertissement' | 'info';

@Component({
  selector: 'app-message',
  imports: [Icone],
  template: `
    <div [class]="'message message-' + type()" role="alert">
      <app-icone [nom]="icone()" />
      <div><ng-content /></div>
    </div>
  `,
})
export class Message {
  readonly type = input<TypeMessage>('info');

  readonly icone = computed(() => {
    switch (this.type()) {
      case 'succes': return 'valide';
      case 'info': return 'info';
      default: return 'alerte';
    }
  });
}
