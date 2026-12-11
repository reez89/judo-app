import { Component, Input, OnChanges, inject, signal } from '@angular/core';
import { IonIcon, ToastController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { play } from 'ionicons/icons';
import { MediaItem } from '../../core/models/media.model';

/**
 * Card media: immagine (o area pastello) con pulsante play al centro.
 * Il colore di fondo arriva dal contenitore tramite --belt-bg / --media-bg.
 */
@Component({
  selector: 'app-media',
  standalone: true,
  imports: [IonIcon],
  template: `
    <div class="media-wrap">
      <div class="media">
        @if (showingVideo(); as v) {
          <video [src]="v.src" controls playsinline autoplay preload="metadata" (error)="onVideoError()"></video>
        } @else {
          @if (primary; as p) {
            <img [src]="p.src" [alt]="p.didascalia || altFallback" [class.placeholder]="p.tipo === 'placeholder'" />
          }
          @if (kanji && !hasPhoto) {
            <span class="kanji" aria-hidden="true">{{ kanji }}</span>
          }
          @if ((primary || videoItem) && (!youtubeItem || videoItem)) {
            <button class="play-btn" type="button" [attr.aria-label]="'Riproduci video' + (altFallback ? ' di ' + altFallback : '')" (click)="onPlayClick()">
              <ion-icon aria-hidden="true" name="play"></ion-icon>
            </button>
          }
          @if (videoItem && !hasPhoto) {
            <span class="provider" aria-hidden="true">Video · {{ videoItem.provider || 'Kodokan' }}</span>
          }
        }
      </div>
      @if (videoFailed()) {
        <p role="status" class="status">Il video non è disponibile sul dispositivo. Puoi aprirlo su YouTube.</p>
      }
      @if (sourceUrl; as url) {
        <a class="source-link" [href]="url" target="_blank" rel="noopener noreferrer">
          {{ videoItem ? 'Fonte: Kodokan · YouTube' : 'Guarda su YouTube · Kodokan' }}
        </a>
      }
    </div>
  `,
  styles: [`
    .media-wrap{ display:flex; flex-direction:column; }
    .media{ position:relative; min-height:170px; border-radius:26px; overflow:hidden;
      background: var(--media-bg, var(--belt-bg, var(--judo-lavender)));
      display:flex; align-items:center; justify-content:center; }
    img, video{ width:100%; display:block; }
    img:not(.placeholder){ max-height:260px; object-fit:contain; background:#fff; }
    img.placeholder{ position:absolute; inset:0; height:100%; object-fit:cover; opacity:.35; mix-blend-mode:multiply; }
    .kanji{ position:absolute; right:-6px; bottom:-22px; font-size:100px; font-weight:700; line-height:1; white-space:nowrap;
      font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif;
      color: var(--belt-fg, var(--judo-lavender-fg)); opacity:.14; pointer-events:none; }
    .play-btn{ position:absolute; width:64px; height:64px; border-radius:32px; border:0;
      display:flex; align-items:center; justify-content:center; cursor:pointer;
      background: var(--judo-ink); color: var(--judo-on-ink); box-shadow: 0 10px 24px rgba(0,0,0,.22); }
    .play-btn ion-icon{ font-size:26px; margin-left:3px; }
    .play-btn:focus-visible{ outline:2px solid var(--judo-purple); outline-offset:3px; }
    .provider{ position:absolute; left:16px; bottom:13px; font-size:13px; font-weight:600;
      color: var(--belt-fg, var(--judo-lavender-fg)); }
    .status{ margin:8px 4px 0; font-size:14px; color: var(--judo-muted); }
    .source-link{ align-self:flex-start; margin:8px 4px 0; font-size:13px; font-weight:600; color: var(--judo-purple); }
  `]
})
export class MediaComponent implements OnChanges {
  private toastCtrl = inject(ToastController);
  @Input() items: MediaItem[] = [];
  @Input() altFallback = '';
  /** Kanji decorativo in filigrana (es. 大外刈). */
  @Input() kanji = '';

  showingVideo = signal<MediaItem | null>(null);
  videoFailed = signal(false);

  ngOnChanges(): void {
    this.showingVideo.set(null);
    this.videoFailed.set(false);
  }

  onVideoError(): void {
    this.videoFailed.set(true);
  }

  constructor() {
    addIcons({ play });
  }

  get primary(): MediaItem | undefined {
    return this.items.find(i => i.tipo !== 'video' && i.tipo !== 'youtube');
  }

  /** Una foto/illustrazione vera (non il segnaposto) occupa la card: niente filigrana. */
  get hasPhoto(): boolean {
    const p = this.primary;
    return !!p && p.tipo !== 'placeholder';
  }

  get videoItem(): MediaItem | undefined {
    return this.items.find(i => i.tipo === 'video');
  }

  get youtubeItem(): MediaItem | undefined {
    return this.items.find(i => i.tipo === 'youtube');
  }

  get sourceUrl(): string | undefined {
    return this.videoItem?.sourceUrl ?? this.youtubeItem?.src;
  }

  async onPlayClick(): Promise<void> {
    const video = this.videoItem;
    if (video) {
      this.videoFailed.set(false);
      this.showingVideo.set(video);
      return;
    }
    const toast = await this.toastCtrl.create({
      message: 'Video in arrivo',
      duration: 2000,
      position: 'bottom'
    });
    await toast.present();
  }
}
