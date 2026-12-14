import { registerGObjectClass } from '../../utils/gjs';
import { Clutter, Mtk, Meta } from '../../gi/ext';
import TilePreview from '../tilepreview/tilePreview';
import LayoutWidget from '../layout/LayoutWidget';
import Layout from '../layout/Layout';
import Tile from '../layout/Tile';
import {
    buildRectangle,
    isPointInsideRect,
    squaredEuclideanDistance,
} from '../../utils/ui';
import GlobalState from '../../utils/globalState';
import { KeyBindingsDirection } from '../../keybindings';

/**
 * A TilingLayout is a group of multiple tile previews. By aggregating all of them,
 * it is possible to easily show and hide each tile at the same time and to get the
 * hovered tile.
 */
export default class TilingLayout extends LayoutWidget<TilePreview> {
    static { registerGObjectClass(this) }

    private _showing: boolean;

    constructor(
        layout: Layout,
        innerGaps: Clutter.Margin,
        outerGaps: Clutter.Margin,
        workarea: Mtk.Rectangle,
        scalingFactor?: number,
    ) {
        super({
            containerRect: workarea,
            parent: global.windowGroup,
            layout,
            innerGaps,
            outerGaps,
            scalingFactor,
        });
        this._showing = false;
        super.relayout();
    }

    _init() {
        super._init();
        this.hide();
    }

    protected buildTile(
        parent: Clutter.Actor,
        rect: Mtk.Rectangle,
        gaps: Clutter.Margin,
        tile: Tile,
    ): TilePreview {
        const prev = new TilePreview({ parent, rect, gaps, tile });
        prev.updateBorderRadius(
            prev.gaps.top > 0,
            prev.gaps.right > 0,
            prev.gaps.bottom > 0,
            prev.gaps.left > 0,
        );
        return prev;
    }

    public get showing(): boolean {
        return this._showing;
    }

    public openBelow(window: Meta.Window) {
        if (this._showing) return;

        const windowActor = window.get_compositor_private() as Clutter.Actor;
        if (!windowActor) return;

        global.windowGroup.set_child_below_sibling(this, windowActor);
        this.open();
    }

    public openAbove(_window: Meta.Window) {
        if (this._showing) return;

        global.windowGroup.set_child_above_sibling(this, null);
        this.open();
    }

    public open(ease: boolean = false) {
        if (this._showing) return;

        this.show();
        this._showing = true;

        this.ease({
            x: this.x,
            y: this.y,
            opacity: 255,
            duration: ease ? GlobalState.get().tilePreviewAnimationTime : 0,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
    }

    public close(ease: boolean = false) {
        if (!this._showing) return;

        this._showing = false;

        this.ease({
            opacity: 0,
            duration: ease ? GlobalState.get().tilePreviewAnimationTime : 0,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => {
                this._hovered?.open();
                this._hovered = undefined;
                this.hide();
            },
        });
    }

    private _hovered?: TilePreview;

    override relayout(params?: Parameters<LayoutWidget<TilePreview>['relayout']>[0]): boolean {
        const changed = super.relayout(params);
        if (changed) this._hovered = undefined;
        return changed;
    }

    public isHovering(point: { x: number; y: number }): boolean {
        return !!this._hovered && isPointInsideRect(point, this._hovered.rect);
    }

    public hoverTileAt(point: { x: number; y: number }): Mtk.Rectangle | undefined {
        const tile = this._previews.find(p => isPointInsideRect(point, p.rect));
        if (tile !== this._hovered) {
            this._hovered?.open(undefined, true);
            tile?.close(true);
            this._hovered = tile;
        }
        return tile?.rect.copy();
    }

    // enlarge the side of the direction and search a tile that contains that point
    // clamp to ensure we do not go outside of the container area (e.g. the screen)
    public findNearestTileDirection(
        source: Mtk.Rectangle,
        direction: KeyBindingsDirection,
        clamp: boolean,
        enlarge: number,
    ): { rect: Mtk.Rectangle; tile: Tile } | undefined {
        if (direction === KeyBindingsDirection.NODIRECTION) return undefined;

        const sourceCoords = {
            x: source.x + source.width / 2,
            y: source.y + source.height / 2,
        };

        switch (direction) {
            case KeyBindingsDirection.RIGHT:
                sourceCoords.x = source.x + source.width + enlarge;
                break;
            case KeyBindingsDirection.LEFT:
                sourceCoords.x = source.x - enlarge;
                break;
            case KeyBindingsDirection.DOWN:
                sourceCoords.y = source.y + source.height + enlarge;
                break;
            case KeyBindingsDirection.UP:
                sourceCoords.y = source.y - enlarge;
                break;
        }

        // if the point to search is outside the container
        if (
            sourceCoords.x < this._containerRect.x ||
            sourceCoords.x >
                this._containerRect.width + this._containerRect.x ||
            sourceCoords.y < this._containerRect.y ||
            sourceCoords.y > this._containerRect.height + this._containerRect.y
        ) {
            if (!clamp) return undefined; // we can already return undefined

            sourceCoords.x = Math.clamp(
                sourceCoords.x,
                this._containerRect.x,
                this._containerRect.width + this._containerRect.x,
            );
            sourceCoords.y = Math.clamp(
                sourceCoords.y,
                this._containerRect.y,
                this._containerRect.height + this._containerRect.y,
            );
        }

        for (let i = 0; i < this._previews.length; i++) {
            const previewFound = this._previews[i];
            if (isPointInsideRect(sourceCoords, previewFound.rect)) {
                return {
                    rect: buildRectangle({
                        x: previewFound.innerX,
                        y: previewFound.innerY,
                        width: previewFound.innerWidth,
                        height: previewFound.innerHeight,
                    }),
                    tile: previewFound.tile,
                };
            }
        }

        return undefined;
    }

    public findNearestTile(
        source: Mtk.Rectangle,
    ): { rect: Mtk.Rectangle; tile: Tile } | undefined {
        let previewFound: TilePreview | undefined;
        let bestDistance = -1;

        const sourceCenter = {
            x: source.x + source.width / 2,
            y: source.y + source.height / 2,
        };

        for (let i = 0; i < this._previews.length; i++) {
            const preview = this._previews[i];

            const previewCenter = {
                x: preview.innerX + preview.innerWidth / 2,
                y: preview.innerY + preview.innerHeight / 2,
            };

            const euclideanDistance = squaredEuclideanDistance(
                previewCenter,
                sourceCenter,
            );

            if (!previewFound || euclideanDistance < bestDistance) {
                previewFound = preview;
                bestDistance = euclideanDistance;
            }
        }

        if (!previewFound) return undefined;

        return {
            rect: buildRectangle({
                x: previewFound.innerX,
                y: previewFound.innerY,
                width: previewFound.innerWidth,
                height: previewFound.innerHeight,
            }),
            tile: previewFound.tile,
        };
    }
}
