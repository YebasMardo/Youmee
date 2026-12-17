import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BreadcrumbBar } from '../../components/breadcrumb-bar/breadcrumb-bar';

/** Static content: nothing to load, nothing to compute. */
@Component({
  selector: 'app-about',
  imports: [RouterLink, BreadcrumbBar],
  templateUrl: './about.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class About {
  protected readonly faq = [
    {
      id: 'faqPrice',
      question: 'Comment le prix est-il calculé ?',
      answer:
        'Le total dépend de la formule choisie (par jour, par heure, ou par jour avec chauffeur) et de la durée de la location. Toute journée ou heure commencée est comptée.',
    },
    {
      id: 'faqDriver',
      question: 'Puis-je louer avec un chauffeur ?',
      answer:
        'Oui, pour les véhicules qui proposent cette option. Le tarif avec chauffeur est un tarif à la journée : il n’existe pas à l’heure.',
    },
    {
      id: 'faqAvailability',
      question: 'Comment savoir si une voiture est disponible ?',
      answer:
        'Sur la page Voitures, indiquez vos dates dans « Disponible du … au … » : seules les voitures libres sur cette période sont affichées.',
    },
    {
      id: 'faqBook',
      question: 'Comment réserver ?',
      answer:
        'Depuis la fiche d’une voiture, choisissez vos dates et votre formule, puis envoyez votre demande. Nous vous contactons pour la confirmer.',
    },
    {
      id: 'faqContact',
      question: 'Comment vous contacter ?',
      answer: 'Par le formulaire de la page Contact, par téléphone ou par email.',
    },
  ];
}
