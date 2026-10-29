import { start } from "repl";
import { PrivateMempool } from "../__test_utils__/PrivateMempool";
import { randTx } from "../__test_utils__/randTx";
import { SharedMempool } from "../SharedMempool";
import { MempoolAppendStatus, MempoolIndex } from "../types";
import exp from "constants";


describe("memIndexes", () => {
    const mem = new SharedArrayBuffer( 32768 );
    SharedMempool.initMemory( mem );
    const mempool = new SharedMempool( mem ) as unknown as PrivateMempool;

    const initialAvailableSpace = mempool._readAvailableSpace();
    const maxTxs = mempool.config.maxTxs;
    const txSize = Math.floor( initialAvailableSpace / maxTxs ) - 16;

    let expectedAvailableSpace = initialAvailableSpace;
    function readAllIndexes(): MempoolIndex[]
    {
        const nTxs = mempool._getTxCount();
        const indexes: MempoolIndex[] = [];
        for( let i = 0; i < nTxs; i++ )
        {
            indexes.push( mempool._readTxIndexAt( i ) );
        }
        return indexes;
    }

    test("read indexes", async () => {
        const indexes = readAllIndexes();
        expect( indexes.length ).toBe( 0 );        
    });

    test("write 1 index", async () => {
        mempool._writeTxIndexAt ( 0, { start: mempool.config.startTxsU8, size: txSize } );
        expectedAvailableSpace -= txSize;
        mempool._incrementTxCount();
    });

    test("read indexes", async () => {
        const indexes = readAllIndexes();
        expect( indexes.length ).toBe( 1 );
        expect( indexes[0] )
        .toEqual({ start: mempool.config.startTxsU8, size: txSize });        
    });

    function clearTxs()
    {
        mempool._writeTxCount( 0 );
        mempool._writeAvailableSpace( initialAvailableSpace );
        expectedAvailableSpace = initialAvailableSpace;
    }

    test("set nTxs to 0 and read indexes", async () => {
        clearTxs();
        const indexes = readAllIndexes();
        expect( indexes.length ).toBe( 0 );        
    });

    test("write maxTxs indexes", async () => {
        for( let i = 0; i < maxTxs; i++ )
        {
            mempool._writeTxIndexAt ( i, { start: mempool.config.startTxsU8 + i * txSize, size: txSize } );
            expectedAvailableSpace -= txSize;
            mempool._incrementTxCount();
        }
        mempool._writeAvailableSpace( expectedAvailableSpace );
        expect( readAllIndexes().length ).toBe( maxTxs );
    });

    test("all indexes are correct", async () => {
        const indexes = readAllIndexes();
        for( let i = 0; i < maxTxs; i++ )
        {
            expect( indexes[i] )
            .toEqual({ start: mempool.config.startTxsU8 + i * txSize, size: txSize });
        }
    });
});