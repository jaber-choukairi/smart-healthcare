import { Pipe, PipeTransform } from '@angular/core';
import { libelle } from '../core/utils';

// {{ 'GRAVITE_CRITIQUE' | libelle }}  ->  Critique
@Pipe({ name: 'libelle' })
export class LibellePipe implements PipeTransform {
  transform(valeur: string | null | undefined): string {
    return libelle(valeur);
  }
}
