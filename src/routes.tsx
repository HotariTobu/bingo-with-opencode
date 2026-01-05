/**
 * TanStack Router ルート定義
 */

import { createRouter, createRoute, createRootRoute, Outlet } from '@tanstack/react-router';
import { HomePage } from './pages/HomePage';
import { PlayerPage } from './pages/PlayerPage';
import { HostPage } from './pages/HostPage';
import { DisplayPage } from './pages/DisplayPage';

// ルートレイアウト
const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// ホームページ
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
});

// 参加者ページ
const playerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/room/$roomId',
  component: PlayerPage,
});

// ホストページ
const hostRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/room/$roomId/host',
  component: HostPage,
});

// 観戦ページ
const displayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/room/$roomId/display',
  component: DisplayPage,
});

// ルートツリー
const routeTree = rootRoute.addChildren([
  indexRoute,
  playerRoute,
  hostRoute,
  displayRoute,
]);

// ルーター
export const router = createRouter({ routeTree });

// 型定義
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
