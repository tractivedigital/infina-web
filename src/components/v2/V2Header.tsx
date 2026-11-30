'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDownIcon } from '@/components/icons';
import { calculatorLinks, companyLinks, productLinks, topLevelLinks, type LinkItem } from '@/config/navigation';
import { siteConfig } from '@/config/site';
import './v2-header.css';

type MenuId = 'products' | 'calculators' | 'company';

const MENUS: { id: MenuId; label: string; items: LinkItem[] }[] = [
  { id: 'products', label: 'Products', items: productLinks },
  { id: 'calculators', label: 'Calculators', items: calculatorLinks },
  { id: 'company', label: 'Company', items: companyLinks },
];

const isCurrent = (pathname: string, href: string) => pathname === href.split('#')[0];

/**
 * Header for the redesigned pages: dropdown menus on desktop, a full-screen menu on phones.
 * Dropdowns follow the disclosure pattern: each trigger is a button with `aria-expanded`, the links inside are plain
 * links (hidden from the tab order while closed). They open on click, Enter or Space, and on mouse hover; they close
 * on Escape, on outside click, on scroll, and when the page changes.
 *
 * Open state lives in `data-*` attributes and React state, never in `className`: the page script adds `is-solid` to
 * the header while scrolling and React must not overwrite it.
 */
export function V2Header() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<MenuId>>(new Set());
  const burger = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  // Leaving the page closes everything.
  useEffect(() => {
    setOpenMenu(null);
    setDrawer(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setOpenMenu((open) => (open ? null : open));
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.vh-item')) setOpenMenu(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenMenu(null);
      setDrawer((open) => {
        if (open) burger.current?.focus();
        return false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // The phone menu is only for narrow screens; stretching the window closes it. It also locks page scrolling.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 981px)');
    const onChange = (e: MediaQueryListEvent) => e.matches && setDrawer(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [drawer]);

  const closeDrawer = useCallback(() => setDrawer(false), []);

  const hoverOpen = (id: MenuId) => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(closeTimer.current);
    setOpenMenu(id);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 150);
  };

  const onItemKey = (e: KeyboardEvent<HTMLLIElement>, id: MenuId) => {
    const links = [...e.currentTarget.querySelectorAll<HTMLAnchorElement>('.vh-panel a')];
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown' && openMenu === id) {
      e.preventDefault();
      links[(i + 1) % links.length]?.focus();
    } else if (e.key === 'ArrowUp' && i >= 0) {
      e.preventDefault();
      links[(i - 1 + links.length) % links.length]?.focus();
    } else if (e.key === 'Escape' && openMenu === id) {
      e.stopPropagation();
      setOpenMenu(null);
      e.currentTarget.querySelector<HTMLButtonElement>('.vh-btn')?.focus();
    }
  };

  const toggleGroup = (id: MenuId) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <header className="nav" id="nav" data-open={drawer}>
        <div className="wrap nav-inner">
          <Link href="/" className="logo" aria-label="Infina home">
            <span>in</span>fina
          </Link>
          <nav className="vh-nav" aria-label="Main">
            <ul className="vh-list" ref={listRef}>
              {MENUS.map((menu) => {
                const open = openMenu === menu.id;
                const here = menu.items.some((i) => isCurrent(pathname, i.href));
                return (
                  <li
                    key={menu.id}
                    className="vh-item"
                    data-open={open}
                    onPointerEnter={hoverOpen(menu.id)}
                    onPointerLeave={hoverClose}
                    onKeyDown={(e) => onItemKey(e, menu.id)}
                  >
                    <button
                      type="button"
                      className="vh-btn"
                      aria-expanded={open}
                      aria-controls={`vh-${menu.id}`}
                      data-current={here || undefined}
                      onClick={() => setOpenMenu(open ? null : menu.id)}
                    >
                      {menu.label}
                      <ChevronDownIcon className="vh-chev" aria-hidden="true" />
                    </button>
                    <ul className="vh-panel" id={`vh-${menu.id}`}>
                      {menu.items.map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
                            {item.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
              {topLevelLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    className="vh-link"
                    href={l.href}
                    aria-current={isCurrent(pathname, l.href) ? 'page' : undefined}
                  >
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="nav-actions">
            <a href={siteConfig.loginUrl} className="login">
              Login
            </a>{' '}
            <a href={siteConfig.loginUrl} className="btn btn-red">
              Check eligibility
            </a>
          </div>
          <button
            ref={burger}
            type="button"
            className="vh-burger"
            aria-expanded={drawer}
            aria-controls="vh-drawer"
            aria-label={drawer ? 'Close menu' : 'Open menu'}
            onClick={() => setDrawer((o) => !o)}
          >
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
          </button>
        </div>
      </header>

      {/* Outside <header>: the header gets a blur filter on scroll, which would trap a fixed child inside it. */}
      <div className="vh-drawer" id="vh-drawer" data-open={drawer} inert={!drawer}>
        <nav aria-label="Menu">
          {MENUS.map((menu) => {
            const open = openGroups.has(menu.id);
            return (
              <div key={menu.id} className="vh-group" data-open={open}>
                <button type="button" aria-expanded={open} onClick={() => toggleGroup(menu.id)}>
                  {menu.label}
                  <ChevronDownIcon className="vh-chev" aria-hidden="true" />
                </button>
                <div className="vh-sub">
                  <ul>
                    {menu.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={closeDrawer}
                          aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}
                        >
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
          {topLevelLinks.map((l) => (
            <Link key={l.href} className="vh-plain" href={l.href} onClick={closeDrawer}>
              {l.title}
            </Link>
          ))}
        </nav>
        <div className="vh-foot">
          <a href={siteConfig.loginUrl} className="btn btn-ghost">
            Login
          </a>
          <a href={siteConfig.loginUrl} className="btn btn-red">
            Check eligibility
          </a>
        </div>
      </div>
    </>
  );
}
