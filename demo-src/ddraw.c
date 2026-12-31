/* Disket DirectDraw denemesi (CC0): 2000'lerin 2D oyunları gibi tam ekran 800x600 16 bit, arka yüzeyler ve sürekli çizim */
#define INITGUID
#include <windows.h>
#include <ddraw.h>
#include <stdio.h>
static LRESULT CALLBACK P(HWND w,UINT m,WPARAM a,LPARAM l){if(m==WM_DESTROY)PostQuitMessage(0);return DefWindowProcA(w,m,a,l);}
static void note(const char*s){FILE*f=fopen("sonuc.txt","ab");fprintf(f,"%s\r\n",s);fclose(f);}
int WINAPI WinMain(HINSTANCE h,HINSTANCE q,LPSTR c,int s){WNDCLASSA k={0};MSG m;HWND w;LPDIRECTDRAW d1=0;LPDIRECTDRAW4 d=0;LPDIRECTDRAWSURFACE4 p=0,b=0,o[24];DDSURFACEDESC2 e;DDBLTFX fx;RECT r;HRESULT hr;DWORD t=GetTickCount(),n=0,i;char z[120];
 DeleteFileA("sonuc.txt");k.lpfnWndProc=P;k.hInstance=h;k.lpszClassName="D";RegisterClassA(&k);w=CreateWindowExA(WS_EX_TOPMOST,"D","D",WS_POPUP|WS_VISIBLE,0,0,800,600,0,0,h,0);
 hr=DirectDrawCreate(0,&d1,0);sprintf(z,"create %lx",hr);note(z);hr=IDirectDraw_QueryInterface(d1,&IID_IDirectDraw4,(void**)&d);hr=IDirectDraw4_SetCooperativeLevel(d,w,DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN);sprintf(z,"coop %lx",hr);note(z);
 hr=IDirectDraw4_SetDisplayMode(d,800,600,16,0,0);sprintf(z,"mod %lx",hr);note(z);memset(&e,0,sizeof e);e.dwSize=sizeof e;e.dwFlags=DDSD_CAPS;e.ddsCaps.dwCaps=DDSCAPS_PRIMARYSURFACE;hr=IDirectDraw4_CreateSurface(d,&e,&p,0);sprintf(z,"birincil %lx",hr);note(z);
 for(i=0;i<24;i++){memset(&e,0,sizeof e);e.dwSize=sizeof e;e.dwFlags=DDSD_CAPS|DDSD_WIDTH|DDSD_HEIGHT;e.ddsCaps.dwCaps=DDSCAPS_OFFSCREENPLAIN;e.dwWidth=800;e.dwHeight=600;hr=IDirectDraw4_CreateSurface(d,&e,&o[i],0);}b=o[0];sprintf(z,"yuzey %lx",hr);note(z);
 while(1){while(PeekMessageA(&m,0,0,0,PM_REMOVE)){if(m.message==WM_QUIT)return 0;DispatchMessageA(&m);} memset(&fx,0,sizeof fx);fx.dwSize=sizeof fx;for(i=0;i<64;i++){RECT k={(i%8)*100,(i/8)*75,(i%8)*100+100,(i/8)*75+75};fx.dwFillColor=(n+i*1021)&0xffff;IDirectDrawSurface4_Blt(o[1+n%23],&k,0,0,DDBLT_COLORFILL|DDBLT_WAIT,&fx);}IDirectDrawSurface4_Blt(b,0,o[1+n%23],0,DDBLT_WAIT,0);{HDC g;if(IDirectDrawSurface4_GetDC(b,&g)==DD_OK){SetRect(&r,50,50,700,100);DrawTextA(g,"Disket DirectDraw denemesi",-1,&r,0);IDirectDrawSurface4_ReleaseDC(b,g);}}IDirectDrawSurface4_Blt(p,0,b,0,DDBLT_WAIT,0);n++;
  if(n==60){sprintf(z,"BITTI 60 kare %lu ms",GetTickCount()-t);note(z);} }}
