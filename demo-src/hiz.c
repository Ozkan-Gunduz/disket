/* Disket hiz olcumu (CC0): islemci, bellek, buyuk/kucuk dosya okuma, yazma, cizim */
#include <windows.h>
#include <stdio.h>
#include <string.h>
static char out[1024]; static BYTE a[1<<20],b[1<<20];
static void row(const char*n,DWORD ms,const char*u,double v){char s[96];sprintf(s,"%s: %lu ms, %.1f %s\r\n",n,ms,v,u);strcat(out,s);}
static LRESULT CALLBACK P(HWND w,UINT m,WPARAM x,LPARAM l){if(m==WM_PAINT){PAINTSTRUCT p;HDC d=BeginPaint(w,&p);RECT r={10,10,620,460};DrawTextA(d,out,-1,&r,0);EndPaint(w,&p);return 0;}if(m==WM_DESTROY)PostQuitMessage(0);return DefWindowProcA(w,m,x,l);}
int WINAPI WinMain(HINSTANCE h,HINSTANCE q,LPSTR c,int s){WNDCLASSA k={0};MSG m;HWND w;DWORD t,i,n,sum=1;FILE*f;HANDLE H;volatile DWORD sink;
 k.lpfnWndProc=P;k.hInstance=h;k.lpszClassName="H";k.hbrBackground=(HBRUSH)GetStockObject(WHITE_BRUSH);RegisterClassA(&k);w=CreateWindowA("H","H",WS_POPUP|WS_VISIBLE,0,0,640,480,0,0,h,0);UpdateWindow(w);
 t=GetTickCount();for(i=0;i<30000000;i++){sum=sum*1664525+1013904223;if(sum&64)sum^=i;}sink=sum;t=GetTickCount()-t;row("islemci",t,"Mislem/sn",30000000*6.0/1000/(t?t:1));
 t=GetTickCount();for(i=0;i<60;i++)memcpy(i&1?a:b,i&1?b:a,1<<20);t=GetTickCount()-t;row("bellek",t,"MB/sn",60000.0/(t?t:1));
 t=GetTickCount();f=fopen("veri.bin","wb");for(i=0;i<8;i++)fwrite(a,1,1<<20,f);fclose(f);t=GetTickCount()-t;row("yazma 8MB",t,"MB/sn",8000.0/(t?t:1));
 t=GetTickCount();f=fopen("E:\\BIG.DAT","rb");for(i=0;i<16;i++)fread(a,1,1<<20,f);fclose(f);t=GetTickCount()-t;row("CD okuma 16MB",t,"MB/sn",16000.0/(t?t:1));
 t=GetTickCount();H=CreateFileA("E:\\BIG.DAT",GENERIC_READ,FILE_SHARE_READ,0,OPEN_EXISTING,0,0);for(i=0;i<20000;i++)ReadFile(H,a,100,&n,0);CloseHandle(H);t=GetTickCount()-t;row("20000 kucuk okuma",t,"okuma/ms",20000.0/(t?t:1));
 t=GetTickCount();{HDC d=GetDC(w);for(i=0;i<2000;i++){RECT r={(int)i%600,(int)i%400,(int)i%600+40,(int)i%400+20};FillRect(d,&r,(HBRUSH)GetStockObject(i&1?GRAY_BRUSH:WHITE_BRUSH));TextOutA(d,r.left,r.top,"Oyuncu",6);}GdiFlush();ReleaseDC(w,d);}t=GetTickCount()-t;row("4000 cizim",t,"cizim/ms",4000.0/(t?t:1));
 strcat(out,"BITTI");f=fopen("sonuc.txt","wb");fwrite(out,1,strlen(out),f);fclose(f);InvalidateRect(w,0,1);while(GetMessageA(&m,0,0,0)>0){TranslateMessage(&m);DispatchMessageA(&m);}return 0;}
